/* ==========================================
   Brick Breaker 게임 - JavaScript 로직 파일
   이 파일은 게임의 수학적 물리 연산과 화면 그리기를 담당합니다.
   ========================================== */

// 1. HTML에서 게임판(Canvas) 객체와 그리기도구(Context) 가져오기
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d'); // 2D 드로잉 기능 활성화

// 2. 패들(Paddle) 설정 변수들
const paddleWidth = 100;    // 패들의 가로 크기(픽셀)
const paddleHeight = 12;   // 패들의 세로 크기(픽셀)
const paddleY = 560;       // 패들의 고정된 Y 위치 (바닥 근처)
let paddleX = (canvas.width - paddleWidth) / 2; // 패들의 시작 X 위치 (가운데)
const paddleSpeed = 7;     // 방향키를 누를 때 패들이 프레임당 이동하는 속도 (픽셀)
const paddleColor = '#E8A33D'; // 패들 색상 (주황색)

// 3. 공(Ball) 설정 변수들
const ballRadius = 8;      // 공의 반지름 (크기)
let ballX = paddleX + paddleWidth / 2; // 공의 시작 X 좌표 (패들 정중앙 위)
let ballY = paddleY - ballRadius;      // 공의 시작 Y 좌표 (패들 바로 위 안착)
let ballDx = 4;            // 공의 가로 이동 방향과 속도 (+면 오른쪽, -면 왼쪽)
let ballDy = -4;           // 공의 세로 이동 방향과 속도 (+면 아래쪽, -면 위쪽)
const ballColor = '#FFFFFF'; // 공의 색상 (흰색)

// 4. 벽돌(Bricks) 설정 변수들
const brickRows = 5;       // 벽돌 줄 수 (가로 줄 개수)
const brickCols = 10;      // 한 줄당 벽돌 개수 (세로 열 개수)
const brickWidth = 68;     // 벽돌의 가로 너비
const brickHeight = 22;    // 벽돌의 세로 높이
const brickPaddingX = 4;   // 벽돌 사이의 가로 여백
const brickPaddingY = 4;   // 벽돌 사이의 세로 여백
const brickStartX = 60;    // 벽돌이 그려지기 시작할 X 위치
const brickStartY = 60;    // 벽돌이 그려지기 시작할 Y 위치
// 벽돌의 줄마다 다른 색상을 주기 위한 배열 (빨강, 주황, 노랑, 초록, 파랑)
const rowColors = ['#E05A4E', '#E8A33D', '#FFD966', '#2E9E5B', '#00AEEF'];

// 5. 2차원 배열을 이용해 50개의 벽돌 객체 생성하기
const bricks = [];
for (let r = 0; r < brickRows; r++) {
    bricks[r] = [];
    for (let c = 0; c < brickCols; c++) {
        // 행과 열 정보를 바탕으로 각 벽돌의 고유한 X, Y 좌표 계산
        const brickX = brickStartX + c * (brickWidth + brickPaddingX);
        const brickY = brickStartY + r * (brickHeight + brickPaddingY);
        bricks[r][c] = {
            x: brickX,
            y: brickY,
            status: 1, // 1은 벽돌이 살아있는 상태, 0은 공에 맞아서 깨진 상태
            color: rowColors[r] // 행에 맞는 색상 지정
        };
    }
}

// 6. 게임 진행 상태 변수들
let isGameStarted = false; // 첫 시작화면 상태 (Spacebar를 눌러야 true가 됨)
let score = 0;             // 점수 기록용 변수
let lives = 3;             // 플레이어 남은 기회(생명) 수
let isGameOver = false;    // 게임 오버 여부
let isWon = false;         // 게임 승리 여부
let isDelayed = true;      // 공이 떨어졌을 때 패들 위에 1초 대기 상태인지 체크
let delayTimer = Date.now() + 1000; // 1초 대기 타이머 기준 시간 설정 (기본 1000ms 뒤)

// 7. 사운드 효과 (Web Audio API 활용)
// 외부 mp3 파일 없이 자바스크립트로 소리를 직접 합성해 냅니다.
let audioCtx = null;

function playBeep() {
    try {
        // 브라우저의 소리 시스템 초기화 (클릭 등의 첫 입력 후에만 동작 가능)
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        // 혹시 비활성화(정지) 상태면 다시 깨움
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        // 주파수를 발생시킬 발진기(Oscillator)와 볼륨을 조절할 게인(Gain) 노드 생성
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = 'sine'; // 부드러운 사인파 형태의 소리 지정
        osc.frequency.setValueAtTime(620, audioCtx.currentTime); // 620Hz의 음높이 (맑은 삑 소리)

        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime); // 소리 크기를 작게(8%) 조절
        // 0.08초 동안 부드럽게 무음(0.001)으로 소리가 줄어들도록 설정 (Fade-Out 효과)
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);

        // 발진기 -> 볼륨조절기 -> 스피커 순서로 오디오 선 연결하기
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start(); // 소리내기 시작
        osc.stop(audioCtx.currentTime + 0.08); // 0.08초 뒤 정지
    } catch (e) {
        console.error("오디오 출력에 실패했습니다:", e);
    }
}

// 8. 키보드 입력 상태 저장소
// 방향키를 꾹 누르고 있을 때 부드럽게 이동하게 하기 위해 누름 유무를 참/거짓으로 관리합니다.
const keys = {
    ArrowLeft: false,
    ArrowRight: false
};

// 키가 눌렸을 때 이벤트 감지
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        keys[e.key] = true;
        e.preventDefault(); // 방향키로 웹페이지 스크롤이 내려가는 현상 방지
    }

    // 스페이스바를 누르면 시작화면 시작 및 종료 후 재시작 진행
    if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault(); // 스페이스바로 스크롤 내려감 방지
        if (!isGameStarted) {
            // 첫 시작 시 오디오 활성화
            try {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (err) {
                console.error("Audio Context 생성 실패:", err);
            }
            isGameStarted = true;
            resetBallAndPaddle();
        } else if (isGameOver || isWon) {
            restartGame(); // 게임 오버나 승리 상태면 처음부터 다시 시작
        }
    }
});

// 키에서 손을 떼었을 때 이벤트 감지
window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        keys[e.key] = false;
    }
});

// 9. 공과 패들 리셋 함수 (공을 하단으로 놓쳐서 생명이 깎였을 때 실행)
function resetBallAndPaddle() {
    paddleX = (canvas.width - paddleWidth) / 2; // 패들을 중앙으로
    ballX = paddleX + paddleWidth / 2;         // 공을 패들 정중앙 위로
    ballY = paddleY - ballRadius;
    ballDx = 4;                                 // 초기 방향 설정
    ballDy = -4;
    isDelayed = true;                           // 1초간 멈춤 활성화
    delayTimer = Date.now() + 1000;             // 1초(1000ms) 타이머 세팅
}

// 10. 게임을 아예 처음부터 다시 시작하는 함수 (스페이스바)
function restartGame() {
    score = 0;
    lives = 3;
    isGameOver = false;
    isWon = false;

    // 모든 벽돌들을 다시 활성화 상태(status = 1)로 복구
    for (let r = 0; r < brickRows; r++) {
        for (let c = 0; c < brickCols; c++) {
            bricks[r][c].status = 1;
        }
    }

    resetBallAndPaddle();
}

// 11. 상태 업데이트 함수 (매 프레임 위치 및 충돌 체크)
function update() {
    if (!isGameStarted) return; // 아직 시작 전이면 아래 물리 연산 생략
    if (isGameOver || isWon) return; // 게임이 끝났다면 정지

    // [1초 대기 모드] 공이 리셋되어 잠시 멈췄을 때
    if (isDelayed) {
        if (Date.now() >= delayTimer) {
            isDelayed = false; // 1초가 지나면 멈춤 해제
        } else {
            // 대기 시간 중에도 패들 조작은 가능하도록 설정!
            if (keys.ArrowLeft) paddleX -= paddleSpeed;
            if (keys.ArrowRight) paddleX += paddleSpeed;
            
            // 패들이 화면 밖으로 나가지 않도록 검사
            if (paddleX < 0) paddleX = 0;
            if (paddleX > canvas.width - paddleWidth) paddleX = canvas.width - paddleWidth;

            // 대기 시간 동안에는 공이 날아가지 않고 패들 중앙 위에 자석처럼 딱 붙어 움직임!
            ballX = paddleX + paddleWidth / 2;
            ballY = paddleY - ballRadius;
            return; // 멈춘 동안 아래의 공 이동 코드 무시
        }
    }

    // A. 키 입력을 받아 패들 움직이기
    if (keys.ArrowLeft) paddleX -= paddleSpeed;
    if (keys.ArrowRight) paddleX += paddleSpeed;

    // 패들이 좌우 화면 끝 경계선 밖으로 나가지 않게 조절
    if (paddleX < 0) paddleX = 0;
    if (paddleX > canvas.width - paddleWidth) paddleX = canvas.width - paddleWidth;

    // B. 공 이동시키기
    ballX += ballDx;
    ballY += ballDy;

    // C. 벽 충돌 처리 (공이 좌우 벽에 부딪혔을 때 방향 튕기기)
    if (ballX - ballRadius <= 0) {
        ballX = ballRadius; // 벽을 파고드는 것을 방지하기 위해 튕긴 지점으로 고정
        ballDx = -ballDx;   // 가로 속도 반전 (왼쪽 -> 오른쪽)
    } else if (ballX + ballRadius >= canvas.width) {
        ballX = canvas.width - ballRadius;
        ballDx = -ballDx;   // 가로 속도 반전 (오른쪽 -> 왼쪽)
    }

    // D. 벽 충돌 처리 (공이 천장 벽에 부딪혔을 때 아래로 튕기기)
    if (ballY - ballRadius <= 0) {
        ballY = ballRadius;
        ballDy = -ballDy;   // 세로 속도 반전 (위쪽 -> 아래쪽)
    }

    // E. 패들과 공 충돌 처리
    // 공이 패들 세로 범위에 도달하고, 가로 위치가 패들 위에 존재할 때
    if (ballY + ballRadius >= paddleY && 
        ballY - ballRadius <= paddleY + paddleHeight &&
        ballX >= paddleX && 
        ballX <= paddleX + paddleWidth &&
        ballDy > 0) { // 공이 떨어지는 중일 때만 튕기기 감지
        
        // 중요 디테일: 공이 패들의 어느 부분에 맞았는지 계산 (-50px ~ +50px 범위)
        const hitPoint = ballX - (paddleX + paddleWidth / 2);
        // 중앙 기준으로 비율 계산 (-1에서 1 사이)
        const normalizedHitPoint = hitPoint / (paddleWidth / 2);
        
        // 맞은 위치에 따라 가로 반사 속도를 다르게 조정!
        // (가운데 맞으면 수직에 가깝게 위로, 가장자리에 맞으면 대각선 멀리 날아감)
        ballDx = normalizedHitPoint * 6;
        ballDy = -Math.abs(ballDy); // 속도를 위로 튕기도록 무조건 반전
    }

    // F. 공과 벽돌의 충돌 처리 (모든 벽돌 검사)
    collisionLoop:
    for (let r = 0; r < brickRows; r++) {
        for (let c = 0; c < brickCols; c++) {
            const b = bricks[r][c];
            if (b.status === 1) { // 살아있는 벽돌에 대해서만 계산
                // 축정렬 바운딩 박스(AABB) 기법으로 사각형 안에 원이 닿았는지 체크
                if (ballX + ballRadius > b.x && 
                    ballX - ballRadius < b.x + brickWidth && 
                    ballY + ballRadius > b.y && 
                    ballY - ballRadius < b.y + brickHeight) {
                    
                    b.status = 0; // 벽돌 부수기 (상태 비활성화)
                    score += 10;  // 점수 10점 추가
                    playBeep();   // 벽돌 부숨 효과음 재생

                    // 모든 벽돌을 깼는지 검사 (승리 체크)
                    let hasBricksLeft = false;
                    for (let row = 0; row < brickRows; row++) {
                        for (let col = 0; col < brickCols; col++) {
                            if (bricks[row][col].status === 1) {
                                hasBricksLeft = true;
                                break;
                            }
                        }
                        if (hasBricksLeft) break;
                    }

                    if (!hasBricksLeft) {
                        isWon = true; // 더 이상 활성화된 벽돌이 없으면 승리!
                    }

                    // 공이 벽돌의 상하좌우 중 어느 곳을 들이받았는지 침범 깊이로 수학적 반사 각도 계산
                    const overlapLeft = (ballX + ballRadius) - b.x;
                    const overlapRight = (b.x + brickWidth) - (ballX - ballRadius);
                    const overlapTop = (ballY + ballRadius) - b.y;
                    const overlapBottom = (b.y + brickHeight) - (ballY - ballRadius);

                    // 좌우 최소 겹침과 상하 최소 겹침 비교
                    const minOverlapX = Math.min(overlapLeft, overlapRight);
                    const minOverlapY = Math.min(overlapTop, overlapBottom);

                    if (minOverlapX < minOverlapY) {
                        ballDx = -ballDx; // 좌우 벽면에 박았으므로 가로 방향 튕기기
                    } else {
                        ballDy = -ballDy; // 위아래에 박았으므로 세로 방향 튕기기
                    }
                    
                    break collisionLoop; // 여러 개가 한 번에 깨지는 이상현상을 막기 위해 한 프레임당 한 개만 충돌 처리 후 탈출
                }
            }
        }
    }

    // G. 바닥으로 공을 놓쳤을 때
    if (ballY - ballRadius > canvas.height) {
        lives--; // 목숨 1 깎기
        if (lives <= 0) {
            isGameOver = true; // 생명이 없으면 게임오버
        } else {
            resetBallAndPaddle(); // 생명이 남아있으면 리셋 대기 상태로
        }
    }
}

// 12. 그리기 함수 (화면 갱신 시마다 실행)
function draw() {
    // 캔버스 깨끗하게 지우기 (매 프레임마다 이전 잔상을 검은색으로 지웁니다)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // A. 배경에 'Brick Breaker' 로고 연하게 그리기
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)'; // 투명도 5%의 아주 연한 흰색
    ctx.font = '900 48px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Brick Breaker', canvas.width / 2, canvas.height / 2);

    // B. 활성화되어 있는 벽돌들을 순서대로 그리기
    for (let r = 0; r < brickRows; r++) {
        for (let c = 0; c < brickCols; c++) {
            const b = bricks[r][c];
            if (b.status === 1) { // 깨지지 않은 살아있는 벽돌만 그림
                // 벽돌 몸통 채우기
                ctx.fillStyle = b.color;
                ctx.fillRect(b.x, b.y, brickWidth, brickHeight);

                // 벽돌 경계 테두리선 얇게 입히기 (테두리가 있어야 조밀해 보입니다)
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)'; // 40% 불투명도의 검은선
                ctx.lineWidth = 1;
                ctx.strokeRect(b.x, b.y, brickWidth, brickHeight);
            }
        }
    }

    // C. 주황색 패들 둥글게 그리기 (두 모서리에 4px 라운딩 효과 적용)
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(paddleX, paddleY, paddleWidth, paddleHeight, 4); // 브라우저 제공 둥근 사각형 도구
    } else {
        ctx.rect(paddleX, paddleY, paddleWidth, paddleHeight); // 미지원 시 일반 사각형으로 대체
    }
    ctx.fillStyle = paddleColor;
    ctx.fill();
    ctx.closePath();

    // D. 네온 빛 글로우(Glow) 효과가 들어간 흰색 공 그리기
    ctx.beginPath();
    ctx.arc(ballX, ballY, ballRadius, 0, Math.PI * 2);
    ctx.fillStyle = ballColor;
    
    // 그림자 기능을 사용하여 발광 네온 효과 연출
    ctx.shadowColor = '#FFFFFF'; // 흰색 그림자
    ctx.shadowBlur = 8;          // 8px 블러 적용
    
    ctx.fill();
    ctx.closePath();
    
    // 중요: 다음 그릴 대상에 원하지 않는 그림자 효과가 적용되지 않도록 초기화 필수!
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // E. 화면 좌측 상단 점수 UI 표시
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '18px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('점수: ' + score, 10, 25);

    // F. 화면 우측 상단 남은 목숨(생명) UI 표시
    ctx.textAlign = 'right';
    ctx.fillText('생명: ' + lives, canvas.width - 10, 25);

    // G. 첫 로딩 대기 시작화면 오버레이 (맥박 뛰는 듯한 반투명 글자 깜빡임 효과)
    if (!isGameStarted) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'; // 어두운 반투명 막 깔기
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 시간의 흐름(Date.now)을 삼각함수(Sin)에 대입하여 0.4~1.0 사이를 반복 깜빡임
        const pulseAlpha = 0.4 + 0.6 * Math.sin(Date.now() / 220);
        ctx.fillStyle = `rgba(255, 255, 255, ${pulseAlpha})`;
        ctx.font = '700 24px "Orbitron", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PRESS SPACE TO START', canvas.width / 2, canvas.height / 2 + 50);
    }

    // H. 공 리셋 대기 화면 (READY...)
    if (isGameStarted && isDelayed && !isGameOver && !isWon) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'; // 미세하게 약간 어둡게
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#00F2FE'; // 네온 청록색 적용
        ctx.font = '900 28px "Orbitron", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('READY...', canvas.width / 2, canvas.height / 2 + 60);
    }

    // I. 게임 오버(패배) 또는 승리(클리어) 결과 화면 처리
    if (isGameOver || isWon) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'; // 무대를 거의 어둡게 덮음
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (isGameOver) {
            ctx.fillStyle = '#E05A4E'; // 실패 시 빨간색 문구
            ctx.font = '900 48px "Orbitron", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 50);
        } else if (isWon) {
            ctx.fillStyle = '#2E9E5B'; // 성공 시 초록색 문구
            ctx.font = '900 48px "Orbitron", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('YOU WIN!', canvas.width / 2, canvas.height / 2 - 50);
        }

        // 최종 기록 점수 표시
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 24px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('최종 점수: ' + score, canvas.width / 2, canvas.height / 2 + 10);

        // 다시 스페이스바를 누르면 시작할 수 있도록 안내
        ctx.fillStyle = '#888888'; // 차분한 회색 문구
        ctx.font = '500 16px "Malgun Gothic", sans-serif';
        ctx.fillText('스페이스바로 재시작', canvas.width / 2, canvas.height / 2 + 60);
    }
}

// 13. 게임 무한 루프 구동 함수 (브라우저 최적화 프레임 동기화 적용)
function gameLoop() {
    update(); // 물리 상태값 계산
    draw();   // 캔버스 화면 그리기
    requestAnimationFrame(gameLoop); // 모니터 주사율에 맞춰 재호출 대기 (초당 대략 60회 실행)
}

// 14. 외부 리소스를 모두 불러온 후 안전하게 루프 구동 시작하기
document.fonts.ready.then(() => {
    requestAnimationFrame(gameLoop); // 폰트 로드 완료 후 루프 개시
});

// 혹시 모를 로딩 지연을 대비해 예외적으로 즉시 실행 조건도 추가
if (document.fonts.status === 'loaded') {
    requestAnimationFrame(gameLoop);
} else {
    draw(); // 초기 화면 1번 선 렌더링
}
