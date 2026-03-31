// Game Constants & Configuration
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const BALL_RADIUS = 12;
const PADDLE_HEIGHT = 16;
const INITIAL_PADDLE_WIDTH = 150;
const BRICK_HEIGHT = 50; // Increased for better fill
const BRICK_PADDING = 6;  // Reduced for denser look
const BRICK_OFFSET_TOP = 60;
const BRICK_OFFSET_LEFT = 50;

// Asset Loading
const ballImg = new Image();
ballImg.src = "assets/ball.png";

const targetImg = new Image();
targetImg.src = "assets/target.png";

const backgroundImg = new Image();
backgroundImg.src = "assets/background.jpg";

const bonusImg = new Image();
bonusImg.src = "assets/bonus.png";

// Game State
let score = 0;
let highScore = localStorage.getItem("highscore") || 0;
let level = 1;
let gameStarted = false;
let paused = false;
let gameOver = false;

let x, y, dx, dy, paddlex;
let currentPaddleWidth = INITIAL_PADDLE_WIDTH;

let seconds = 0;
let timerInterval;

let bricks = [];
let brickRowCount = 5;
let brickColumnCount = 5;
let bricksLeft = 0;

let activePowerups = { widePaddle: 0, slowBall: 0 };

// Rounding Rect Polyfill (for paddle/bricks fallback)
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        this.beginPath();
        this.moveTo(x + r, y);
        this.arcTo(x + w, y, x + w, y + h, r);
        this.arcTo(x + w, y + h, x, y + h, r);
        this.arcTo(x, y + h, x, y, r);
        this.arcTo(x, y, x + w, y, r);
        this.closePath();
        return this;
    }
}

// Initial UI Setup
document.getElementById("naj-rezultat").innerText = highScore;

// Core Game Functions
function initGame(showMenu = false) {
    score = 0;
    level = 1;
    seconds = 0;
    gameStarted = false;
    gameOver = false;
    paused = false;
    updateStats();
    initLevel(level);
    
    if (showMenu) {
        document.getElementById("overlay").classList.add("active");
        document.querySelectorAll(".menu").forEach(m => m.style.display = "none");
        document.getElementById("start-menu").style.display = "block";
    } else {
        document.getElementById("overlay").classList.remove("active");
    }
}

function initLevel(lvl) {
    brickRowCount = Math.min(2 + lvl, 5); // Level 1: 3, Level 2: 4, Level 3+: 5
    brickColumnCount = Math.min(5 + lvl, 10); // More columns instead of rows
    const baseSpeed = 5 + (lvl * 0.5); // Slower initial speed and gentler scaling
    
    x = WIDTH / 2;
    y = HEIGHT - 60;
    dx = baseSpeed * (Math.random() > 0.5 ? 1 : -1);
    dy = -baseSpeed;
    
    paddlex = (WIDTH - INITIAL_PADDLE_WIDTH) / 2;
    currentPaddleWidth = INITIAL_PADDLE_WIDTH;
    
    initBricks();
    resetPowerups();
    document.getElementById("nivo").innerText = lvl;
}

function initBricks() {
    const totalBrickWidth = WIDTH - (BRICK_OFFSET_LEFT * 2);
    const brickWidth = (totalBrickWidth / brickColumnCount) - BRICK_PADDING;
    bricks = [];
    bricksLeft = 0;
    for (let c = 0; c < brickColumnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brickRowCount; r++) {
            const type = Math.random() < 0.12 ? "bonus" : "normal";
            bricks[c][r] = { x: 0, y: 0, status: 1, type: type, width: brickWidth };
            bricksLeft++;
        }
    }
}

function resetPowerups() {
    activePowerups.widePaddle = 0;
    activePowerups.slowBall = 0;
    currentPaddleWidth = INITIAL_PADDLE_WIDTH;
    const bi = document.getElementById("bonus-info");
    if (bi) bi.innerHTML = "";
}

// Input Handling
let rightPressed = false;
let leftPressed = false;

document.addEventListener("keydown", (e) => {
    if (e.key === "Right" || e.key === "ArrowRight") rightPressed = true;
    else if (e.key === "Left" || e.key === "ArrowLeft") leftPressed = true;
    else if (e.key.toLowerCase() === "p") togglePause();
});

document.addEventListener("keyup", (e) => {
    if (e.key === "Right" || e.key === "ArrowRight") rightPressed = false;
    else if (e.key === "Left" || e.key === "ArrowLeft") leftPressed = false;
});

// Logic Functions
function collisionDetection() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            let b = bricks[c][r];
            if (b.status === 1) {
                if (x > b.x && x < b.x + b.width && y > b.y && y < b.y + BRICK_HEIGHT) {
                    dy = -dy;
                    b.status = 0;
                    score += 10;
                    bricksLeft--;
                    if (b.type === "bonus") applyRandomPowerup();
                    updateStats();
                    if (bricksLeft === 0) levelUp();
                }
            }
        }
    }
}

function applyRandomPowerup() {
    const powerups = ["wide-paddle", "slow-ball", "extra-points"];
    const rand = powerups[Math.floor(Math.random() * powerups.length)];
    if (rand === "wide-paddle") {
        currentPaddleWidth = INITIAL_PADDLE_WIDTH * 1.6;
        activePowerups.widePaddle = 600;
        showBonusMsg("ŠIROK PLOŠČEK");
    } else if (rand === "slow-ball") {
        if (activePowerups.slowBall === 0) { dx *= 0.5; dy *= 0.5; }
        activePowerups.slowBall = 600;
        showBonusMsg("POČASNA ŽOGA");
    } else if (rand === "extra-points") {
        score += 100;
        showBonusMsg("+100 TOČK!");
    }
}

function showBonusMsg(msg) {
    const bi = document.getElementById("bonus-info");
    if (!bi) return;
    const el = document.createElement("div");
    el.className = "active-bonus";
    el.innerText = msg;
    bi.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 500);
    }, 4000);
}

function levelUp() {
    level++;
    document.getElementById("overlay").classList.add("active");
    document.querySelectorAll(".menu").forEach(m => m.style.display = "none");
    document.getElementById("level-win-menu").style.display = "block";
    gameStarted = false;
    clearInterval(timerInterval);
}

function handleGameOver() {
    gameOver = true;
    gameStarted = false;
    clearInterval(timerInterval);
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("highscore", highScore);
        document.getElementById("naj-rezultat").innerText = highScore;
    }
    document.getElementById("final-score-msg").innerText = "Dosežene točke: " + score;
    document.getElementById("overlay").classList.add("active");
    document.querySelectorAll(".menu").forEach(m => m.style.display = "none");
    document.getElementById("game-over-menu").style.display = "block";
}

function togglePause() {
    if (!gameStarted || gameOver) return;
    paused = !paused;
    if (paused) {
        document.getElementById("overlay").classList.add("active");
        document.getElementById("pause-menu").style.display = "block";
        clearInterval(timerInterval);
    } else {
        document.getElementById("overlay").classList.remove("active");
        document.querySelectorAll(".menu").forEach(m => m.style.display = "none");
        timerInterval = setInterval(updateTimer, 1000);
    }
}

function updateStats() {
    document.getElementById("tocke").innerText = score;
    document.getElementById("nivo").innerText = level;
}

function updateTimer() {
    seconds++;
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = (seconds % 60).toString().padStart(2, "0");
    document.getElementById("cas").innerText = `${mins}:${secs}`;
}

// Drawing Functions
function drawBall() {
    ctx.save();
    ctx.shadowBlur = 5;
    ctx.shadowColor = "rgba(168, 85, 247, 0.4)";
    try {
        if (ballImg.complete) {
            ctx.drawImage(ballImg, x - BALL_RADIUS, y - BALL_RADIUS, BALL_RADIUS * 2, BALL_RADIUS * 2);
        } else throw "not loaded";
    } catch(e) {
        // Fallback
        ctx.beginPath();
        ctx.rect(x - BALL_RADIUS, y - BALL_RADIUS, BALL_RADIUS * 2, BALL_RADIUS * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.closePath();
    }
    ctx.restore();
}

function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddlex, HEIGHT - PADDLE_HEIGHT - 10, currentPaddleWidth, PADDLE_HEIGHT);
    ctx.fillStyle = "#00f0ff";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.closePath();
    ctx.restore();
}

function drawBricks() {
    const totalBrickWidth = WIDTH - (BRICK_OFFSET_LEFT * 2);
    const brickWidth = (totalBrickWidth / brickColumnCount) - BRICK_PADDING;
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            let b = bricks[c][r];
            if (b.status === 1) {
                let brickX = (c * (brickWidth + BRICK_PADDING)) + BRICK_OFFSET_LEFT;
                let brickY = (r * (BRICK_HEIGHT + BRICK_PADDING)) + BRICK_OFFSET_TOP;
                b.x = brickX;
                b.y = brickY;
                b.width = brickWidth;
                
                if (b.type === "bonus") {
                    try {
                        if (bonusImg.complete) {
                            const size = BRICK_HEIGHT * 1.5; 
                            const offsetX = (brickWidth - size) / 2;
                            ctx.drawImage(bonusImg, brickX + offsetX, brickY, size, BRICK_HEIGHT);
                        } else throw "not loaded";
                    } catch(e) {
                        ctx.fillStyle = "#fff";
                        ctx.fillRect(brickX, brickY, brickWidth, BRICK_HEIGHT);
                    }
                } else {
                    try {
                        if (targetImg.complete) {
                            // Scale to fill height and center horizontally to fill most of the width
                            const size = Math.min(brickWidth, BRICK_HEIGHT * 1.5); 
                            const offsetX = (brickWidth - size) / 2;
                            ctx.drawImage(targetImg, brickX + offsetX, brickY, size, BRICK_HEIGHT);
                        } else throw "not loaded";
                    } catch(e) {
                        ctx.beginPath();
                        ctx.rect(brickX, brickY, brickWidth, BRICK_HEIGHT);
                        ctx.fillStyle = "#ff00ff";
                        ctx.fill();
                        ctx.strokeStyle = "#fff";
                        ctx.stroke();
                        ctx.closePath();
                    }
                }
            }
        }
    }
}

let lastTime = 0;
function drawLoop(timestamp = 0) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 16.66;
    if (dt > 2) dt = 2; // Cap delta to prevent tunneling during major lag
    lastTime = timestamp;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    
    // Background is now handled by CSS for performance
    
    if (!gameStarted || paused || gameOver) {
        if (!gameStarted && !gameOver) {
            drawBricks();
            drawPaddle();
        }
    } else {
        drawBricks();
        drawBall();
        drawPaddle();
        collisionDetection();
        
        // Wall Bouncing
        if (x + dx > WIDTH - BALL_RADIUS || x + dx < BALL_RADIUS) dx = -dx;
        if (y + dy < BALL_RADIUS) dy = -dy;
        else if (y + dy > HEIGHT - BALL_RADIUS - 15) {
            if (x > paddlex && x < paddlex + currentPaddleWidth) {
                let deltaX = x - (paddlex + currentPaddleWidth / 2);
                dx = 10 * (deltaX / currentPaddleWidth);
                dy = -Math.abs(dy);
            } else handleGameOver();
        }
        
        // Paddle Movement
        const paddleSpeed = 12 * dt;
        if (rightPressed && paddlex < WIDTH - currentPaddleWidth) paddlex += paddleSpeed;
        else if (leftPressed && paddlex > 0) paddlex -= paddleSpeed;
        
        x += dx * dt; y += dy * dt;
        
        // Powerup Decay
        if (activePowerups.widePaddle > 0) {
            activePowerups.widePaddle -= dt;
            if (activePowerups.widePaddle <= 0) {
                activePowerups.widePaddle = 0;
                currentPaddleWidth = INITIAL_PADDLE_WIDTH;
            }
        }
        if (activePowerups.slowBall > 0) {
            activePowerups.slowBall -= dt;
            if (activePowerups.slowBall <= 0) {
                activePowerups.slowBall = 0;
                dx *= 2; dy *= 2;
            }
        }
    }
    requestAnimationFrame(drawLoop);
}

// Event Bindings
document.getElementById("start-btn").onclick = () => {
    document.getElementById("overlay").classList.remove("active");
    initGame();
    gameStarted = true;
    timerInterval = setInterval(updateTimer, 1000);
};

document.getElementById("instructions-btn").onclick = () => {
    document.getElementById("start-menu").style.display = "none";
    document.getElementById("instructions-menu").style.display = "block";
};

document.getElementById("back-btn").onclick = () => {
    document.getElementById("instructions-menu").style.display = "none";
    document.getElementById("start-menu").style.display = "block";
};

document.getElementById("resume-btn").onclick = togglePause;
document.getElementById("restart-btn").onclick = () => {
    document.getElementById("overlay").classList.remove("active");
    initGame();
    gameStarted = true;
    timerInterval = setInterval(updateTimer, 1000);
};

document.getElementById("main-menu-btn").onclick = () => {
    initGame(true);
};
document.getElementById("next-level-btn").onclick = () => {
    document.getElementById("overlay").classList.remove("active");
    initLevel(level);
    gameStarted = true;
    timerInterval = setInterval(updateTimer, 1000);
};

// Start the show
initGame(true);
drawLoop();
