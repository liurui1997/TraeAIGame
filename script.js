// 游戏配置
const CONFIG = {
    GRID_SIZE: 20,
    INITIAL_SPEED: 150,
    SPEED_INCREMENT: 10,
    POINTS_PER_FOOD: 10,
    LEVEL_THRESHOLD: 50
};

// 游戏状态
let gameState = {
    canvas: null,
    ctx: null,
    snake: [],
    food: {},
    direction: 'right',
    nextDirection: 'right',
    score: 0,
    highScore: 0,
    level: 1,
    speed: CONFIG.INITIAL_SPEED,
    isPlaying: false,
    isPaused: false,
    gameLoop: null
};

// 初始化游戏
function initGame() {
    // 获取DOM元素
    gameState.canvas = document.getElementById('gameCanvas');
    gameState.ctx = gameState.canvas.getContext('2d');
    
    // 加载最高分
    gameState.highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
    document.getElementById('highScore').textContent = gameState.highScore;
    
    // 初始化UI事件
    initEventListeners();
    
    // 初始化游戏状态
    resetGame();
    
    // 绘制初始游戏界面
    drawGame();
}

// 初始化事件监听器
function initEventListeners() {
    // 键盘控制
    document.addEventListener('keydown', handleKeyPress);
    
    // 按钮控制
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('pauseBtn').addEventListener('click', togglePause);
    document.getElementById('resetBtn').addEventListener('click', resetGame);
    document.getElementById('restartBtn').addEventListener('click', resetGame);
    
    // 触摸控制（移动设备）
    initTouchControls();
}

// 初始化触摸控制
function initTouchControls() {
    const touchControls = document.createElement('div');
    touchControls.className = 'touch-controls';
    touchControls.innerHTML = `
        <div></div>
        <button id="upBtn" class="touch-btn">↑</button>
        <div></div>
        <button id="leftBtn" class="touch-btn">←</button>
        <button id="downBtn" class="touch-btn">↓</button>
        <button id="rightBtn" class="touch-btn">→</button>
    `;
    document.querySelector('.game-container').appendChild(touchControls);
    
    // 触摸按钮事件
    document.getElementById('upBtn').addEventListener('click', () => changeDirection('up'));
    document.getElementById('leftBtn').addEventListener('click', () => changeDirection('left'));
    document.getElementById('downBtn').addEventListener('click', () => changeDirection('down'));
    document.getElementById('rightBtn').addEventListener('click', () => changeDirection('right'));
}

// 处理键盘按键
function handleKeyPress(event) {
    switch(event.key) {
        case 'ArrowUp':
            event.preventDefault();
            changeDirection('up');
            break;
        case 'ArrowDown':
            event.preventDefault();
            changeDirection('down');
            break;
        case 'ArrowLeft':
            event.preventDefault();
            changeDirection('left');
            break;
        case 'ArrowRight':
            event.preventDefault();
            changeDirection('right');
            break;
        case ' ':
            event.preventDefault();
            togglePause();
            break;
        case 'Enter':
            event.preventDefault();
            if (!gameState.isPlaying) startGame();
            break;
    }
}

// 改变蛇的移动方向
function changeDirection(newDirection) {
    // 防止反向移动
    const opposites = {
        'up': 'down',
        'down': 'up',
        'left': 'right',
        'right': 'left'
    };
    
    if (opposites[newDirection] !== gameState.direction) {
        gameState.nextDirection = newDirection;
    }
}

// 重置游戏
function resetGame() {
    // 停止当前游戏循环
    if (gameState.gameLoop) {
        clearInterval(gameState.gameLoop);
        gameState.gameLoop = null;
    }
    
    // 重置游戏状态
    gameState.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    gameState.direction = 'right';
    gameState.nextDirection = 'right';
    gameState.score = 0;
    gameState.level = 1;
    gameState.speed = CONFIG.INITIAL_SPEED;
    gameState.isPlaying = false;
    gameState.isPaused = false;
    
    // 生成初始食物
    generateFood();
    
    // 更新UI
    updateScore();
    document.getElementById('level').textContent = gameState.level;
    document.getElementById('pauseBtn').textContent = '暂停';
    
    // 显示开始界面，隐藏游戏结束界面
    document.getElementById('gameStart').classList.remove('hidden');
    document.getElementById('gameOver').classList.add('hidden');
    
    // 绘制游戏
    drawGame();
}

// 开始游戏
function startGame() {
    if (gameState.isPlaying && !gameState.isPaused) return;
    
    gameState.isPlaying = true;
    gameState.isPaused = false;
    
    // 隐藏开始界面
    document.getElementById('gameStart').classList.add('hidden');
    
    // 开始游戏循环
    if (!gameState.gameLoop) {
        gameState.gameLoop = setInterval(gameTick, gameState.speed);
    }
}

// 暂停/继续游戏
function togglePause() {
    if (!gameState.isPlaying) return;
    
    gameState.isPaused = !gameState.isPaused;
    
    if (gameState.isPaused) {
        clearInterval(gameState.gameLoop);
        gameState.gameLoop = null;
        document.getElementById('pauseBtn').textContent = '继续';
    } else {
        gameState.gameLoop = setInterval(gameTick, gameState.speed);
        document.getElementById('pauseBtn').textContent = '暂停';
    }
}

// 游戏主循环
function gameTick() {
    if (!gameState.isPlaying || gameState.isPaused) return;
    
    // 更新方向
    gameState.direction = gameState.nextDirection;
    
    // 移动蛇
    moveSnake();
    
    // 检查碰撞
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    // 检查是否吃到食物
    if (checkFoodCollision()) {
        eatFood();
    }
    
    // 绘制游戏
    drawGame();
}

// 移动蛇
function moveSnake() {
    const head = { ...gameState.snake[0] };
    
    // 根据方向移动头部
    switch(gameState.direction) {
        case 'up':
            head.y--;
            break;
        case 'down':
            head.y++;
            break;
        case 'left':
            head.x--;
            break;
        case 'right':
            head.x++;
            break;
    }
    
    // 添加新头部
    gameState.snake.unshift(head);
}

// 检查碰撞
function checkCollision() {
    const head = gameState.snake[0];
    
    // 墙壁碰撞
    if (head.x < 0 || head.x >= gameState.canvas.width / CONFIG.GRID_SIZE ||
        head.y < 0 || head.y >= gameState.canvas.height / CONFIG.GRID_SIZE) {
        return true;
    }
    
    // 自身碰撞
    for (let i = 1; i < gameState.snake.length; i++) {
        if (head.x === gameState.snake[i].x && head.y === gameState.snake[i].y) {
            return true;
        }
    }
    
    return false;
}

// 生成食物
function generateFood() {
    let newFood;
    let isOnSnake;
    
    do {
        isOnSnake = false;
        newFood = {
            x: Math.floor(Math.random() * (gameState.canvas.width / CONFIG.GRID_SIZE)),
            y: Math.floor(Math.random() * (gameState.canvas.height / CONFIG.GRID_SIZE))
        };
        
        // 检查食物是否生成在蛇身上
        for (const segment of gameState.snake) {
            if (newFood.x === segment.x && newFood.y === segment.y) {
                isOnSnake = true;
                break;
            }
        }
    } while (isOnSnake);
    
    gameState.food = newFood;
}

// 检查是否吃到食物
function checkFoodCollision() {
    const head = gameState.snake[0];
    return head.x === gameState.food.x && head.y === gameState.food.y;
}

// 吃到食物
function eatFood() {
    // 增加分数
    gameState.score += CONFIG.POINTS_PER_FOOD;
    updateScore();
    
    // 检查是否升级
    if (gameState.score >= gameState.level * CONFIG.LEVEL_THRESHOLD) {
        levelUp();
    }
    
    // 生成新食物
    generateFood();
    
    // 播放音效
    playSound('eat');
}

// 升级
function levelUp() {
    gameState.level++;
    gameState.speed = Math.max(50, CONFIG.INITIAL_SPEED - (gameState.level - 1) * CONFIG.SPEED_INCREMENT);
    
    // 更新UI
    document.getElementById('level').textContent = gameState.level;
    
    // 重新设置游戏循环速度
    if (gameState.gameLoop) {
        clearInterval(gameState.gameLoop);
        gameState.gameLoop = setInterval(gameTick, gameState.speed);
    }
    
    // 播放音效
    playSound('levelUp');
}

// 更新分数
function updateScore() {
    document.getElementById('score').textContent = gameState.score;
    
    // 更新最高分
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        document.getElementById('highScore').textContent = gameState.highScore;
        localStorage.setItem('snakeHighScore', gameState.highScore);
    }
}

// 游戏结束
function gameOver() {
    gameState.isPlaying = false;
    gameState.isPaused = false;
    
    // 停止游戏循环
    clearInterval(gameState.gameLoop);
    gameState.gameLoop = null;
    
    // 更新UI
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('gameOver').classList.remove('hidden');
    
    // 播放音效
    playSound('gameOver');
}

// 绘制游戏
function drawGame() {
    // 清空画布
    gameState.ctx.clearRect(0, 0, gameState.canvas.width, gameState.canvas.height);
    
    // 绘制蛇
    drawSnake();
    
    // 绘制食物
    drawFood();
    
    // 如果游戏暂停，绘制暂停提示
    if (gameState.isPaused) {
        drawPauseScreen();
    }
}

// 绘制蛇
function drawSnake() {
    gameState.snake.forEach((segment, index) => {
        gameState.ctx.fillStyle = index === 0 ? '#48bb78' : '#38a169';
        gameState.ctx.fillRect(
            segment.x * CONFIG.GRID_SIZE,
            segment.y * CONFIG.GRID_SIZE,
            CONFIG.GRID_SIZE - 1,
            CONFIG.GRID_SIZE - 1
        );
        
        // 绘制蛇头眼睛
        if (index === 0) {
            drawEyes(segment);
        }
    });
}

// 绘制蛇头眼睛
function drawEyes(head) {
    gameState.ctx.fillStyle = '#ffffff';
    const eyeSize = CONFIG.GRID_SIZE / 8;
    const eyeOffset = CONFIG.GRID_SIZE / 4;
    
    switch(gameState.direction) {
        case 'up':
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + eyeOffset,
                head.y * CONFIG.GRID_SIZE + eyeOffset,
                eyeSize, eyeSize
            );
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                head.y * CONFIG.GRID_SIZE + eyeOffset,
                eyeSize, eyeSize
            );
            break;
        case 'down':
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + eyeOffset,
                head.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                eyeSize, eyeSize
            );
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                head.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                eyeSize, eyeSize
            );
            break;
        case 'left':
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + eyeOffset,
                head.y * CONFIG.GRID_SIZE + eyeOffset,
                eyeSize, eyeSize
            );
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + eyeOffset,
                head.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                eyeSize, eyeSize
            );
            break;
        case 'right':
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                head.y * CONFIG.GRID_SIZE + eyeOffset,
                eyeSize, eyeSize
            );
            gameState.ctx.fillRect(
                head.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                head.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE - eyeOffset - eyeSize,
                eyeSize, eyeSize
            );
            break;
    }
}

// 绘制食物
function drawFood() {
    gameState.ctx.fillStyle = '#f56565';
    gameState.ctx.beginPath();
    gameState.ctx.arc(
        gameState.food.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2,
        gameState.food.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2,
        CONFIG.GRID_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    gameState.ctx.fill();
}

// 绘制暂停屏幕
function drawPauseScreen() {
    gameState.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    gameState.ctx.fillRect(0, 0, gameState.canvas.width, gameState.canvas.height);
    
    gameState.ctx.fillStyle = '#ffffff';
    gameState.ctx.font = '30px Arial';
    gameState.ctx.textAlign = 'center';
    gameState.ctx.fillText('游戏暂停', gameState.canvas.width / 2, gameState.canvas.height / 2);
}

// 播放音效
function playSound(type) {
    // 这里可以添加音效播放逻辑
    // 由于浏览器限制，需要用户交互后才能播放音频
    console.log(`播放${type}音效`);
}

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', initGame);