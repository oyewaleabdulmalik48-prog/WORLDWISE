/* WORLDWISE PUBLIC HOMEPAGE ACTIONS
   Fixes the Join Us and Get Started buttons. */
window.openRegistration = function () {
    const header = document.getElementById("publicHeader");
    const home = document.getElementById("home");
    const features = document.getElementById("features");
    const about = document.getElementById("about");
    const account = document.getElementById("account");
    const registrationPanel = document.getElementById("registrationPanel");
    const loginSection = document.getElementById("login");

    [header, home, features, about].forEach(function (section) {
        if (section) section.style.display = "none";
    });

    if (account) account.style.display = "block";
    if (registrationPanel) registrationPanel.style.display = "block";
    if (loginSection) loginSection.style.display = "none";

    if (account) {
        account.scrollIntoView({ behavior: "smooth", block: "start" });
    }
};

window.openWorldwiseLogin = function () {
    const account = document.getElementById("account");
    const registrationPanel = document.getElementById("registrationPanel");
    const loginSection = document.getElementById("login");

    ["publicHeader", "home", "features", "about"].forEach(function (id) {
        const section = document.getElementById(id);
        if (section) section.style.display = "none";
    });

    if (account) account.style.display = "block";
    if (registrationPanel) registrationPanel.style.display = "none";
    if (loginSection) loginSection.style.display = "block";

    if (loginSection) loginSection.scrollIntoView({ behavior: "smooth", block: "start" });
};


// WORLDWISE SUPABASE CONNECTION
const SUPABASE_URL = "https://liyohodlofmncldeagre.supabase.co";
const SUPABASE_KEY = "sb_publishable_az-3dD9QGNKC0XGNCbsX_g_qWhHbC_l";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
// WORLDWISE AUTHENTICATION LISTENER

db.auth.onAuthStateChange(function(
    /** @type {string} */ event,
    /** @type {object|null} */ session
) {
    if (event === "SIGNED_IN" && session) {

        localStorage.setItem(
            "worldwiseRememberedEmail",
            session.user.email
        );

        console.log("WORLDWISE user signed in.");

    }

    if (event === "PASSWORD_RECOVERY") {

        const resetSection = document.getElementById(
            "resetPasswordSection"
        );

        if (resetSection) {
            resetSection.style.display = "block";
            resetSection.scrollIntoView({
                behavior: "smooth"
            });
        }

    }

});
// WORLDWISE REGISTRATION — EMAIL CONFIRMATION LINK

const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();

    const password = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!email.endsWith("@gmail.com")) {
        alert("Please enter a valid Gmail address.");
        return;
    }

    if (password.length < 6) {
        alert("Password must contain at least 6 characters.");
        return;
    }

    if (password !== confirmPassword) {
        alert("Your passwords do not match.");
        return;
    }

    if (!window.studentPhotoData) {
        alert("Please capture your profile photo first.");
        return;
    }

    const registerButton = document.getElementById("registerBtn");

    try {

        registerButton.disabled = true;
        registerButton.textContent = "CREATING ACCOUNT...";

        const { error } = await db.auth.signUp({

            email: email,
            password: password,

            options: {
                emailRedirectTo: window.location.origin,
                data: {
                    full_name: fullName
                }
            }

        });

        if (error) {
            alert(error.message);
            return;
        }

        localStorage.setItem("worldwiseRememberedEmail", email);
        localStorage.setItem("worldwisePendingEmail", email);
        localStorage.setItem("worldwisePendingName", fullName);
        localStorage.setItem(
            "worldwisePendingStudentPhoto",
            window.studentPhotoData
        );

        alert(
            "Registration successful! Please check your Gmail and click the confirmation link."
        );

    } catch(error) {

        alert("Registration error: " + error.message);
        console.error(error);

    } finally {

        registerButton.disabled = false;
        registerButton.textContent = "CREATE ACCOUNT →";

    }

});


// WORLDWISE LOGIN SYSTEM
// ==================================

const loginForm = document.getElementById("loginForm");

const loginPassword = document.getElementById("loginPassword");

const togglePassword = document.getElementById("togglePassword");

const loginButton = document.getElementById("loginButton");

const rememberMe = document.getElementById("rememberMe");


// SHOW / HIDE PASSWORD

if (togglePassword && loginPassword) togglePassword.addEventListener("click", function() {

    if (loginPassword.type === "password") {

        loginPassword.type = "text";
        togglePassword.textContent = "Hide";

    } else {

        loginPassword.type = "password";
        togglePassword.textContent = "Show";

    }

});


// REMEMBER EMAIL

const savedEmail = localStorage.getItem("worldwiseRememberedEmail");

if (savedEmail) {
    const loginEmailInput = document.getElementById("loginEmail");
    if (loginEmailInput) loginEmailInput.value = savedEmail;
    if (rememberMe) rememberMe.checked = true;
}


// LOGIN PROCESS

loginForm.addEventListener("submit", async function(/** @type {SubmitEvent} */ e) {

    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = loginPassword.value;

if (!email) {
    alert("Please enter the email address you used to register.");
    return;
}

    if (rememberMe && rememberMe.checked) {
        localStorage.setItem("worldwiseRememberedEmail", email);
    } else {
        localStorage.removeItem("worldwiseRememberedEmail");
    }

    try {

        loginButton.disabled = true;
        loginButton.textContent = "LOGGING IN...";


        // SIGN IN STUDENT

        const { error } = await db.auth.signInWithPassword({

            email: email,
            password: password

        });


        if (error) {

            alert(error.message);
            return;

        }


        // GET STUDENT INFORMATION

        const { data: userData, error: userError } =
            await db.auth.getUser();


        if (userError) {

            alert(userError.message);
            return;

        }


        const user = userData.user;

        let profilePhotoPath =
            user.user_metadata?.profile_photo_path;


        // CHECK FOR PENDING PROFILE PHOTO

        const pendingPhoto = localStorage.getItem(
            "worldwisePendingStudentPhoto"
        );


        if (pendingPhoto) {

            try {

                const response = await fetch(pendingPhoto);

                const blob = await response.blob();

                const photoFile = new File(
                    [blob],
                    "profile.jpg",
                    { type: "image/jpeg" }
                );


                const newPhotoPath = user.id + "/profile.jpg";


                const { error: uploadError } = await db.storage
                    .from("student-photos")
                    .upload(newPhotoPath, photoFile, {

                        contentType: "image/jpeg",
                        upsert: true

                    });


                if (uploadError) {

                    alert("Photo upload failed: " + uploadError.message);

                } else {

                    const { error: updateError } =
                        await db.auth.updateUser({

                            data: {
                                profile_photo_path: newPhotoPath
                            }

                        });


                    if (updateError) {

                        alert("Profile update failed: " + updateError.message);

                    } else {

                        profilePhotoPath = newPhotoPath;

                        localStorage.removeItem(
                            "worldwisePendingStudentPhoto"
                        );

                    }

                }

            } catch(photoError) {

                console.error("Photo upload error:", photoError);

            }

        }


        // DISPLAY STUDENT NAME AND EMAIL

        document.getElementById("userName").textContent =
            user.user_metadata?.full_name || "WORLDWISE Member";
        const greeting = document.getElementById("dashboardGreeting");
        if (greeting) greeting.textContent = "Welcome, " + (user.user_metadata?.full_name || "WORLDWISE Member") + " 👋";

        document.getElementById("userEmail").textContent =
            user.email;


        // DISPLAY PROFILE PHOTO

        const photo = document.getElementById("userProfilePhoto");

        const defaultIcon = document.getElementById("defaultProfileIcon");

        photo.style.display = "none";

        defaultIcon.style.display = "block";


        if (profilePhotoPath) {

            const { data: photoData, error: photoError } =
                await db.storage
                    .from("student-photos")
                    .createSignedUrl(profilePhotoPath, 3600);


            if (!photoError && photoData) {

                photo.src = photoData.signedUrl;

                photo.style.display = "block";

                defaultIcon.style.display = "none";

            } else {

                console.error("Photo display error:", photoError);

            }

        }


        // WELCOME MESSAGE

        alert("Welcome back to WORLDWISE! 🌍");


        // RESET FORM

        loginForm.reset();

        loginPassword.type = "password";

        togglePassword.textContent = "Show";


       // SHOW STUDENT DASHBOARD

const dashboard = document.getElementById("dashboard");

if (!dashboard) {
    alert("Dashboard section not found!");
    return;
}

// HIDE HOMEPAGE SECTIONS
["home", "features", "about", "login", "publicHeader"].forEach(id => {
    const section = document.getElementById(id);
    if (section) {
        section.style.display = "none";
    }
});

// SHOW ACCOUNT CONTAINER
const accountSection = document.getElementById("account");

if (accountSection) {
    accountSection.style.display = "block";
}

// HIDE REGISTRATION PANEL
const registrationPanel = document.getElementById("registrationPanel");

if (registrationPanel) {
    registrationPanel.style.display = "none";
}

// SHOW DASHBOARD
dashboard.style.setProperty("display", "block", "important");

dashboard.scrollIntoView({
    behavior: "smooth",
    block: "start"
});

console.log("WORLDWISE dashboard displayed successfully.");
// SHOW TEMPORARY WELCOME MESSAGE

const welcomeToast = document.getElementById("welcomeToast");
const welcomeMessage = document.getElementById("welcomeMessage");

const studentName =
    user.user_metadata?.full_name || "WORLDWISE Member";

welcomeMessage.textContent = "Welcome back, " + studentName + "! 🌍";

welcomeToast.classList.remove("show");
void welcomeToast.offsetWidth;
welcomeToast.classList.add("show");

setTimeout(() => {
    welcomeToast.classList.remove("show");
}, 4200);


// PLAY WELCOME CHIME

try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.12, audioContext.currentTime + index * 0.15);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + index * 0.15 + 0.3
        );

        oscillator.start(audioContext.currentTime + index * 0.15);
        oscillator.stop(audioContext.currentTime + index * 0.15 + 0.3);
    });

} catch(error) {
    console.log("Welcome sound unavailable:", error);
}

    } catch(error) {

        alert("Login failed: " + error.message);

        console.error(error);

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "LOGIN →";

    }

});
// WORLDWISE LOGOUT SYSTEM

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", async function() {

    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    alert("You have successfully logged out.");

    // Hide dashboard
    document.getElementById("dashboard").style.display = "none";

    // Show homepage sections
  document.getElementById("publicHeader").style.display = "";
    document.getElementById("home").style.display = "flex";
    document.getElementById("features").style.display = "block";
    document.getElementById("about").style.display = "block";
    document.getElementById("account").style.display = "block";
    document.getElementById("login").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});
// OPEN WORLDWISE AI

window.openAI = function() {

    document.getElementById("dashboard").style.display = "none";

    document.getElementById("aiAssistant").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// RETURN TO DASHBOARD

window.closeAI = function() {

    document.getElementById("aiAssistant").style.display = "none";

    document.getElementById("dashboard").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE AI CHAT SYSTEM

const aiChatForm = document.getElementById("aiChatForm");

aiChatForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const messageInput = document.getElementById("aiMessage");
    const chatMessages = document.getElementById("chatMessages");

    const message = messageInput.value.trim();

    if (message === "") {
        return;
    }

    // Display user's message
    const userMessage = document.createElement("div");

    userMessage.className = "ai-message user-message";

    userMessage.textContent = message;

    chatMessages.appendChild(userMessage);

    // Clear input
    messageInput.value = "";

    // Temporary response
    const aiReply = document.createElement("div");

    aiReply.className = "ai-message";

    aiReply.textContent =
        "Thanks for your message! WORLDWISE AI is being connected to its intelligence system. 🌍";

    chatMessages.appendChild(aiReply);

    chatMessages.scrollTop = chatMessages.scrollHeight;

});
// WORLDWISE EDUCATION CENTRE

window.openEducation = function() {

    document.getElementById("dashboard").style.display = "none";

    document.getElementById("educationCentre").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// RETURN TO DASHBOARD

window.closeEducation = function() {

    document.getElementById("educationCentre").style.display = "none";

    document.getElementById("dashboard").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE BIOLOGY PAGE

window.openBiology = function() {

    document.getElementById("educationCentre").style.display = "none";

    document.getElementById("departmentSubjects").style.display = "none";

    document.getElementById("biologyPage").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE MATHEMATICS NAVIGATION

// OPEN MATHEMATICS CLASS SELECTION

window.openMathematics = function() {

    document.getElementById("educationCentre").style.display = "none";

    document.getElementById("departmentSubjects").style.display = "none";

    document.getElementById("mathClassSelection").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// SELECT MATHEMATICS CLASS
window.selectedMathLevel = "SS1";

window.selectMathClass = function(level = "SS1") {

    window.selectedMathLevel = level;

    document.getElementById("mathClassSelection").style.display = "none";

    document.getElementById("selectedMathContent").style.display = "block";

    document.getElementById("selectedMathTitle").textContent =
        "📐 WORLDWISE MATHEMATICS - " + level;

    document.getElementById("selectedMathDescription").textContent =
        "Welcome to your " + level + " Mathematics learning centre.";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

// BACK TO MATHEMATICS CLASS SELECTION
window.closeSelectedMathContent = function() {

    document.getElementById("selectedMathContent").style.display = "none";

    document.getElementById("mathClassSelection").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// RETURN TO SUBJECTS

window.closeBiology = function() {

    document.getElementById("biologyPage").style.display = "none";

    document.getElementById("educationCentre").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE MATHEMATICS CLOSE FUNCTION

// WORLDWISE BIOLOGY NOTES

window.openBiologyNotes = function() {

    document.getElementById("biologyPage").style.display = "none";

    document.getElementById("biologyNotes").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// RETURN TO BIOLOGY

window.closeBiologyNotes = function() {

    document.getElementById("biologyNotes").style.display = "none";

    document.getElementById("biologyPage").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE BIOLOGY LESSONS

window.openBiologyLessons = function() {

    document.getElementById("biologyPage").style.display = "none";

    document.getElementById("biologyLessons").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// RETURN TO BIOLOGY

window.closeBiologyLessons = function() {

    document.getElementById("biologyLessons").style.display = "none";

    document.getElementById("biologyPage").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE BIOLOGY PRACTICE

window.openBiologyPractice = function() {

    document.getElementById("biologyPage").style.display = "none";

    document.getElementById("biologyPractice").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// RETURN TO BIOLOGY

window.closeBiologyPractice = function() {

    document.getElementById("biologyPractice").style.display = "none";

    document.getElementById("biologyPage").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// CHECK BIOLOGY ANSWERS

/**
 * @param {number} question
 * @param {string} answer
 */

window.checkBiologyAnswer = function(question, answer) {
    const correctAnswers = {
        1: "B",
        2: "C"
    };

    const feedback = document.getElementById(
        "biologyFeedback" + question
    );

    if (answer === correctAnswers[question]) {

        feedback.textContent = "🎉 Correct! Well done!";

    } else {

        feedback.textContent = "❌ Not quite. Try again!";

    }

};
// WORLDWISE BIOLOGY QUIZ

// WORLDWISE DYNAMIC BIOLOGY QUIZ

let biologyQuizQuestions = [];
let biologyQuizIndex = 0;
let biologyQuizScore = 0;
let biologyQuizAnswered = false;

window.openBiologyQuiz = async function() {

    document.getElementById("biologyPage").style.display = "none";
    document.getElementById("biologyQuiz").style.display = "block";

    const container = document.getElementById("quizQuestionContainer");

    container.innerHTML = "<p>Loading Biology questions...</p>";

    biologyQuizScore = 0;
    biologyQuizIndex = 0;

    document.getElementById("quizScore").textContent = "Your score: 0";

    const { data, error } = await db
        .from("quiz_questions")
        .select("*")
        .eq("subject", "Biology")
        .eq("is_active", true);

    if (error) {
    container.innerHTML =
        "<p>Database error: " + error.message + "</p>";

    console.error("WORLDWISE Quiz Error:", error);
    return;
}

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No Biology questions are available yet.</p>";
        return;
    }

    biologyQuizQuestions = data.sort(() => Math.random() - 0.5);

    showBiologyQuestion();

    window.scrollTo({ top: 0, behavior: "smooth" });
};


function showBiologyQuestion() {

    const container = document.getElementById("quizQuestionContainer");

    biologyQuizAnswered = false;

    if (biologyQuizIndex >= biologyQuizQuestions.length) {

        container.innerHTML = `
            <h3>🎉 Quiz Completed!</h3>
            <p>You answered all available questions.</p>
            <h3>Your final score: ${biologyQuizScore}/${biologyQuizQuestions.length}</h3>
            <button onclick="openBiologyQuiz()">Try Again</button>
        `;

        return;
    }

    const question = biologyQuizQuestions[biologyQuizIndex];

    container.innerHTML = `
        <h3>Question ${biologyQuizIndex + 1} of ${biologyQuizQuestions.length}</h3>

        <p>${question.question}</p>

        <button onclick="answerDatabaseQuiz('A')">A. ${question.option_a}</button>
        <button onclick="answerDatabaseQuiz('B')">B. ${question.option_b}</button>
        <button onclick="answerDatabaseQuiz('C')">C. ${question.option_c}</button>
        <button onclick="answerDatabaseQuiz('D')">D. ${question.option_d}</button>

        <p id="databaseQuizFeedback"></p>

        <button id="nextDatabaseQuestion" onclick="nextDatabaseQuestion()" style="display:none;">
            Next Question →
        </button>
    `;
}

// WORLDWISE QUIZ SOUND EFFECTS

/**
 * @param {boolean} correct
 */
/**
 * @param {boolean} correct
 */
async function playQuizSound(correct) {

    let audioContext = window.quizAudioContext;

    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        window.quizAudioContext = audioContext;
    }

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    /**
     * @param {number} frequency
     * @param {number} startTime
     * @param {number} duration
     */
    function playTone(frequency, startTime, duration) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }

    const now = audioContext.currentTime;

    if (correct) {
        playTone(523, now, 0.2);
        playTone(659, now + 0.2, 0.2);
        playTone(784, now + 0.4, 0.35);
    } else {
        playTone(392, now, 0.3);
        playTone(330, now + 0.3, 0.4);
    }
}
/**
 * @param {string} answer
 */
window.answerDatabaseQuiz = function(answer) {

    if (biologyQuizAnswered) return;

    biologyQuizAnswered = true;

    const question = biologyQuizQuestions[biologyQuizIndex];

    const feedback = document.getElementById("databaseQuizFeedback");

   if (answer === question.correct_answer) {

    biologyQuizScore++;
     window.showQuizGlitter();

    playQuizSound(true);

    feedback.textContent = "🎉 HURRAY! Correct! Excellent work!";

} else {

    playQuizSound(false);

    feedback.textContent = "😔 Oops! Incorrect. Keep learning!";
}

    document.getElementById("quizScore").textContent =
        "Your score: " + biologyQuizScore;

    document.querySelectorAll("#quizQuestionContainer button").forEach(button => {
        if (button.id !== "nextDatabaseQuestion") {
            button.disabled = true;
        }
    });

    document.getElementById("nextDatabaseQuestion").style.display = "inline-block";
};


window.nextDatabaseQuestion = function() {

    biologyQuizIndex++;

    showBiologyQuestion();
};


window.closeBiologyQuiz = function() {

    document.getElementById("biologyQuiz").style.display = "none";

    document.getElementById("biologyPage").style.display = "block";

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE FLOATING GLITTER ANIMATION

window.showQuizGlitter = function() {

    const glitterSymbols = ["✨", "🌟", "⭐", "💫", "🎉"];

    for (let i = 0; i < 35; i++) {

        const glitter = document.createElement("span");

        glitter.className = "quiz-glitter";

        glitter.textContent =
            glitterSymbols[Math.floor(Math.random() * glitterSymbols.length)];

        glitter.style.left = Math.random() * 100 + "vw";

        glitter.style.animationDelay = Math.random() * 1.5 + "s";

        document.body.appendChild(glitter);

        setTimeout(() => {
            glitter.remove();
        }, 5000);
    }
};
// WORLDWISE MATHEMATICS QUIZ SYSTEM

let mathematicsQuizQuestions = [];
let mathematicsQuizIndex = 0;
let mathematicsQuizScore = 0;
let mathematicsQuizAnswered = false;

window.openMathematicsQuiz = async function() {

   document.getElementById("selectedMathContent").style.display = "none";
    document.getElementById("mathematicsQuiz").style.display = "block";

    const container = document.getElementById("mathematicsQuestionContainer");

    container.innerHTML = "<p>Loading Mathematics questions...</p>";

    mathematicsQuizScore = 0;
    mathematicsQuizIndex = 0;

    document.getElementById("mathematicsQuizScore").textContent = "Your score: 0";

    const { data, error } = await db
    .from("quiz_questions")
    .select("*")
    .eq("subject", "Mathematics")
    .in("class_level", [window.selectedMathLevel, "YES"])
    .eq("is_active", true);

    if (error) {
        container.innerHTML = "<p>Database error: " + error.message + "</p>";
        console.error(error);
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No Mathematics questions available yet.</p>";
        return;
    }

    mathematicsQuizQuestions = data.sort(() => Math.random() - 0.5);

    showMathematicsQuestion();

    window.scrollTo({ top: 0, behavior: "smooth" });
};


function showMathematicsQuestion() {

    const container = document.getElementById("mathematicsQuestionContainer");

    mathematicsQuizAnswered = false;

    if (mathematicsQuizIndex >= mathematicsQuizQuestions.length) {

        container.innerHTML = `
            <h3>🎉 Quiz Completed!</h3>
            <p>You answered all available questions.</p>
            <h3>Your final score: ${mathematicsQuizScore}/${mathematicsQuizQuestions.length}</h3>
            <button onclick="openMathematicsQuiz()">Try Again</button>
        `;

        return;
    }

    const question = mathematicsQuizQuestions[mathematicsQuizIndex];

    container.innerHTML = `
        <h3>Question ${mathematicsQuizIndex + 1} of ${mathematicsQuizQuestions.length}</h3>
        <p>${question.question}</p>

        <button onclick="answerMathematicsQuiz('A')">A. ${question.option_a}</button>
        <button onclick="answerMathematicsQuiz('B')">B. ${question.option_b}</button>
        <button onclick="answerMathematicsQuiz('C')">C. ${question.option_c}</button>
        <button onclick="answerMathematicsQuiz('D')">D. ${question.option_d}</button>

        <p id="mathematicsQuizFeedback"></p>

        <button id="nextMathematicsQuestion"
            onclick="nextMathematicsQuestion()"
            style="display:none;">
            Next Question →
        </button>
    `;
}

/**
 * @param {string} answer
 */
window.answerMathematicsQuiz = function(answer) {

    if (mathematicsQuizAnswered) return;

    mathematicsQuizAnswered = true;

    const question = mathematicsQuizQuestions[mathematicsQuizIndex];

    const feedback = document.getElementById("mathematicsQuizFeedback");

    if (answer === question.correct_answer) {

        mathematicsQuizScore++;

        window.showQuizGlitter();
        playQuizSound(true);

        feedback.textContent = "🎉 HURRAY! Correct! Excellent work!";

    } else {

        playQuizSound(false);

        feedback.textContent = "😔 Oops! Incorrect. Keep learning!";
    }

    document.getElementById("mathematicsQuizScore").textContent =
        "Your score: " + mathematicsQuizScore;

    document.querySelectorAll("#mathematicsQuestionContainer button").forEach(button => {
        if (button.id !== "nextMathematicsQuestion") {
            button.disabled = true;
        }
    });

    document.getElementById("nextMathematicsQuestion").style.display = "inline-block";
};


window.nextMathematicsQuestion = function() {

    mathematicsQuizIndex++;

    showMathematicsQuestion();
};

// CLOSE MATHEMATICS QUIZ
window.closeMathematicsQuiz = function() {

    document.getElementById("mathematicsQuiz").style.display = "none";

    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// OPEN MATHEMATICS NOTES
window.openMathNotes = function() {

    document.getElementById("selectedMathContent").style.display = "none";

    document.getElementById("mathematicsNotes").style.display = "none";

    document.getElementById("ss1MathNotes").style.display = "none";
    document.getElementById("ss2MathNotes").style.display = "none";
    document.getElementById("ss3MathNotes").style.display = "none";

    const pages = {
        SS1: "ss1MathNotes",
        SS2: "ss2MathNotes",
        SS3: "ss3MathNotes"
    };

    document.getElementById(
        pages[window.selectedMathLevel]
    ).style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// CLOSE MATHEMATICS NOTES
window.closeMathNotes = function() {

    document.getElementById("mathematicsNotes").style.display = "none";

    document.getElementById("ss1MathNotes").style.display = "none";
    document.getElementById("ss2MathNotes").style.display = "none";
    document.getElementById("ss3MathNotes").style.display = "none";

    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// OPEN MATHEMATICS LEVEL
window.openMathLevel = function(level = "ss1") {

    document.getElementById("mathematicsNotes").style.display = "none";
    document.getElementById("selectedMathContent").style.display = "none";

    const pages = {
        ss1: "ss1MathNotes",
        ss2: "ss2MathNotes",
        ss3: "ss3MathNotes"
    };

    document.getElementById("ss1MathNotes").style.display = "none";
    document.getElementById("ss2MathNotes").style.display = "none";
    document.getElementById("ss3MathNotes").style.display = "none";

    document.getElementById(pages[level]).style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

// CLOSE MATHEMATICS LEVEL
window.closeMathLevel = function(pageId = "") {

    document.getElementById(pageId).style.display = "none";

    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

// CLOSE MATHEMATICS NOTES
window.closeMathNotes = function() {

    document.getElementById("mathematicsNotes").style.display = "none";

    document.getElementById("mathematicsPage").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// OPEN MATHEMATICS LESSONS
window.openMathLessons = function() {

    document.getElementById("selectedMathContent").style.display = "none";

    document.getElementById("mathematicsLessons").style.display = "block";

    document.getElementById("mathLessonsTitle").textContent =
        "📚 " + window.selectedMathLevel + " MATHEMATICS LESSONS";

    document.getElementById("mathLessonsDescription").textContent =
        "Explore Mathematics lessons for " + window.selectedMathLevel + ".";
// MATHEMATICS LESSON TOPICS

const mathLessons = {

    SS1: [
        "Number Bases",
        "Fractions, Decimals and Percentages",
        "Approximation and Significant Figures",
        "Indices and Standard Form",
        "Logarithms",
        "Algebraic Expressions",
        "Linear Equations",
        "Factorisation",
        "Geometry and Angles",
        "Mensuration",
        "Statistics",
        "Sets"
    ],
  

    SS2: [
        "Quadratic Equations",
        "Simultaneous Equations",
        "Sequences and Series",
        "Variation",
        "Surds",
        "Trigonometry",
        "Coordinate Geometry",
        "Circle Geometry",
        "Probability",
        "Statistics",
        "Vectors",
        "Bearings and Distances"
    ],

    SS3: [
        "Differentiation",
        "Integration",
        "Advanced Trigonometry",
        "Permutations and Combinations",
        "Probability Distributions",
        "Advanced Coordinate Geometry",
        "Circle Theorems",
        "Mensuration of Solids",
        "Linear Programming",
        "Statistics and Data Analysis",
        "WAEC and NECO Revision"
    ]

};

const container = document.getElementById("mathLessonsContainer");

container.innerHTML = "";

const selectedLessons = mathLessons[window.selectedMathLevel];

for (let index = 0; index < selectedLessons.length; index++) {

    const topic = selectedLessons[index];
    container.innerHTML += `
        <div class="feature-card">
            <h3>Lesson ${index + 1}</h3>
            <p>${topic}</p>
            <button onclick="window.selectedMathTopic='${topic}'; openMathLesson()">
                Start Lesson →
            </button>
        </div>
    `;

  }
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

// CLOSE MATHEMATICS LESSONS
window.closeMathLessons = function() {

    document.getElementById("mathematicsLessons").style.display = "none";

    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE MATHEMATICS LESSON LIBRARY

const mathLessonLibrary = {

    "Number Bases": `
        <h3>Introduction to Number Bases</h3>
        <p>A number base is the number of digits used in a number system.</p>
        <h3>Common Number Bases</h3>
        <ul>
            <li>Base 2 – Binary</li>
            <li>Base 8 – Octal</li>
            <li>Base 10 – Decimal</li>
            <li>Base 16 – Hexadecimal</li>
        </ul>
        <h3>Worked Example</h3>
        <p>Convert 1011₂ to base 10.</p>
        <p>= 1 × 2³ + 0 × 2² + 1 × 2¹ + 1 × 2⁰</p>
        <p>= 8 + 0 + 2 + 1</p>
        <p><strong>Answer = 11₁₀</strong></p>
        <h3>Practice</h3>
        <ol>
            <li>Convert 1010₂ to base 10.</li>
            <li>Convert 15₁₀ to base 2.</li>
        </ol>
    `,

    "Fractions, Decimals and Percentages": `
        <h3>Fractions</h3>
        <p>A fraction represents part of a whole.</p>
        <p>Example: 12/18 = 2/3.</p>
        <h3>Decimals</h3>
        <p>Decimals represent numbers using a decimal point.</p>
        <p>Example: 0.5 = 1/2.</p>
        <h3>Percentages</h3>
        <p>Percentage means parts per hundred.</p>
        <p>Example: 25% = 25/100 = 1/4.</p>
        <h3>Practice</h3>
        <ol>
            <li>Simplify 15/20.</li>
            <li>Convert 0.75 to a fraction.</li>
            <li>Find 20% of 150.</li>
        </ol>
    `,

    "Approximation and Significant Figures": `
        <h3>Meaning</h3>
        <p>Approximation means expressing a number to a required degree of accuracy.</p>
        <h3>Example</h3>
        <p>Round 47.386 to 2 decimal places.</p>
        <p><strong>Answer: 47.39</strong></p>
        <h3>Practice</h3>
        <ol>
            <li>Round 8.764 to 2 decimal places.</li>
            <li>Round 4567 to 2 significant figures.</li>
        </ol>
    `,

    "Indices and Standard Form": `
        <h3>Indices</h3>
        <p>Indices are powers that show repeated multiplication.</p>
        <p>Example: 2³ = 2 × 2 × 2 = 8.</p>
        <h3>Standard Form</h3>
        <p>Standard form expresses a number as A × 10ⁿ, where 1 ≤ A &lt; 10.</p>
        <p>Example: 4500 = 4.5 × 10³.</p>
        <h3>Practice</h3>
        <ol>
            <li>Evaluate 3².</li>
            <li>Express 72000 in standard form.</li>
        </ol>
    `,

       "Logarithms": `
        <h3>Logarithms</h3>
        <p>A logarithm is the power to which a base must be raised to obtain a number.</p>
        <h3>Example</h3>
        <p>Since 2³ = 8, log₂8 = 3.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find log₂16.</li>
            <li>Find log₁₀100.</li>
        </ol>
    `,

    "Algebraic Expressions": `
<h3>Meaning of Algebra</h3>
<p>Algebra uses letters and symbols to represent unknown numbers.</p>
<h3>Example</h3>
<p>Simplify: 3x + 2x - 4</p>
<p>Answer: 5x - 4</p>
<h3>Practice</h3>
<ol>
<li>Simplify 4a + 3a.</li>
<li>Simplify 7x - 2x + 5.</li>
</ol>
`,

"Linear Equations": `
<h3>Meaning</h3>
<p>A linear equation is an equation in which the highest power of the variable is 1.</p>
<h3>Worked Example</h3>
<p>Solve: 2x + 4 = 12</p>
<p>2x = 12 - 4</p>
<p>2x = 8</p>
<p><strong>x = 4</strong></p>
<h3>Practice</h3>
<ol>
<li>Solve x + 5 = 13.</li>
<li>Solve 3x = 21.</li>
</ol>
`,

"Factorisation": `
<h3>Meaning</h3>
<p>Factorisation is the process of expressing an algebraic expression as a product of factors.</p>
<h3>Example</h3>
<p>Factorise: 6x + 12</p>
<p>Take out the common factor 6.</p>
<p><strong>Answer: 6(x + 2)</strong></p>
<h3>Practice</h3>
<ol>
<li>Factorise 4x + 8.</li>
<li>Factorise 5a + 15.</li>
</ol>
`,

"Geometry and Angles": `
<h3>Meaning</h3>
<p>Geometry is the branch of Mathematics that studies shapes, sizes and positions.</p>
<h3>Types of Angles</h3>
<ul>
<li>Acute angle: less than 90°.</li>
<li>Right angle: exactly 90°.</li>
<li>Obtuse angle: greater than 90° but less than 180°.</li>
<li>Straight angle: exactly 180°.</li>
</ul>
<h3>Practice</h3>
<ol>
<li>What is a right angle?</li>
<li>Classify an angle of 120°.</li>
</ol>
`,

"Mensuration": `
<h3>Meaning</h3>
<p>Mensuration deals with measuring lengths, areas and volumes.</p>
<h3>Important Formula</h3>
<p>Area of a rectangle = Length × Breadth.</p>
<p>Area of a triangle = 1/2 × Base × Height.</p>
<h3>Worked Example</h3>
<p>A rectangle has length 8 cm and breadth 5 cm.</p>
<p>Area = 8 × 5 = <strong>40 cm²</strong>.</p>
<h3>Practice</h3>
<ol>
<li>Find the area of a rectangle measuring 9 cm by 4 cm.</li>
<li>Find the area of a triangle with base 10 cm and height 6 cm.</li>
</ol>
`,

"Statistics": `
<h3>Meaning</h3>
<p>Statistics is the collection, organisation, presentation and interpretation of data.</p>
<h3>Measures of Central Tendency</h3>
<ul>
<li>Mean: Sum of values divided by number of values.</li>
<li>Median: Middle value after arranging the data.</li>
<li>Mode: Most frequently occurring value.</li>
</ul>
<h3>Worked Example</h3>
<p>Find the mean of 2, 4, 6, 8.</p>
<p>Mean = 20 ÷ 4 = <strong>5</strong>.</p>
<h3>Practice</h3>
<ol>
<li>Find the mean of 3, 5, 7.</li>
<li>Find the mode of 2, 3, 3, 4, 5.</li>
</ol>
`,

"Sets": `
<h3>Meaning</h3>
<p>A set is a well-defined collection of objects or elements.</p>
<h3>Example</h3>
<p>A = {1, 2, 3, 4, 5}</p>
<p>The elements of A are 1, 2, 3, 4 and 5.</p>
<h3>Set Operations</h3>
<ul>
<li>Union (∪)</li>
<li>Intersection (∩)</li>
<li>Complement</li>
</ul>
<h3>Practice</h3>
<ol>
<li>Write the elements of A = {2, 4, 6}.</li>
<li>Find the union of {1, 2} and {2, 3}.</li>
</ol>
    `,

    "Quadratic Equations": `
        <h3>Meaning</h3>
        <p>A quadratic equation is an equation whose highest power is 2.</p>
        <h3>General Form</h3>
        <p>ax² + bx + c = 0</p>
        <h3>Worked Example</h3>
        <p>Solve: x² - 5x + 6 = 0</p>
        <p>(x - 2)(x - 3) = 0</p>
        <p><strong>x = 2 or x = 3</strong></p>
        <h3>Practice</h3>
        <ol>
            <li>Solve x² - 7x + 12 = 0.</li>
            <li>Solve x² - 9 = 0.</li>
        </ol>
    `,

    "Simultaneous Equations": `
        <h3>Meaning</h3>
        <p>Simultaneous equations are two or more equations solved together.</p>
        <h3>Worked Example</h3>
        <p>x + y = 7</p>
        <p>x - y = 1</p>
        <p>Adding: 2x = 8, so x = 4.</p>
        <p>Therefore y = 3.</p>
        <h3>Practice</h3>
        <ol>
            <li>Solve x + y = 10 and x - y = 2.</li>
            <li>Solve x + y = 8 and x - y = 4.</li>
        </ol>
    `,

    "Sequences and Series": `
        <h3>Meaning</h3>
        <p>A sequence is an ordered list of numbers following a pattern.</p>
        <h3>Arithmetic Sequence</h3>
        <p>2, 5, 8, 11, 14...</p>
        <p>Common difference = 3.</p>
        <h3>Formula</h3>
        <p>Tn = a + (n - 1)d</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the next two terms: 3, 6, 9, 12.</li>
            <li>Find the 10th term of 2, 4, 6, 8...</li>
        </ol>
    `,

    "Variation": `
        <h3>Meaning</h3>
        <p>Variation describes how one quantity changes in relation to another.</p>
        <h3>Direct Variation</h3>
        <p>y ∝ x, therefore y = kx.</p>
        <h3>Worked Example</h3>
        <p>If y = 12 when x = 3, find k.</p>
        <p>12 = 3k, therefore k = 4.</p>
        <h3>Practice</h3>
        <ol>
            <li>If y = 20 when x = 5, find k.</li>
            <li>If y = 3x, find y when x = 7.</li>
        </ol>
    `,

    "Surds": `
        <h3>Meaning</h3>
        <p>A surd is an irrational root that cannot be simplified into a rational number.</p>
        <h3>Example</h3>
        <p>√12 = √(4 × 3) = 2√3.</p>
        <h3>Practice</h3>
        <ol>
            <li>Simplify √20.</li>
            <li>Simplify √45.</li>
        </ol>
    `,

    "Trigonometry": `
        <h3>Meaning</h3>
        <p>Trigonometry studies the relationship between angles and sides of triangles.</p>
        <h3>Important Ratios</h3>
        <ul>
            <li>sin θ = Opposite / Hypotenuse</li>
            <li>cos θ = Adjacent / Hypotenuse</li>
            <li>tan θ = Opposite / Adjacent</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>Write the formula for sine.</li>
            <li>Find sin 30°.</li>
        </ol>
    `,

    "Coordinate Geometry": `
        <h3>Meaning</h3>
        <p>Coordinate geometry studies shapes using points on a Cartesian plane.</p>
        <h3>Gradient Formula</h3>
        <p>m = (y₂ - y₁) / (x₂ - x₁)</p>
        <h3>Worked Example</h3>
        <p>Find the gradient between (1, 2) and (3, 6).</p>
        <p>m = (6 - 2) / (3 - 1) = 2.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the gradient between (2, 3) and (4, 7).</li>
            <li>Find the midpoint of (2, 4) and (6, 8).</li>
        </ol>
    `,

    "Circle Geometry": `
        <h3>Meaning</h3>
        <p>Circle geometry studies angles, chords, arcs and other properties of circles.</p>
        <h3>Important Theorem</h3>
        <p>The angle at the centre is twice the angle at the circumference standing on the same arc.</p>
        <h3>Practice</h3>
        <ol>
            <li>If the angle at the centre is 100°, find the angle at the circumference.</li>
            <li>What is a chord?</li>
        </ol>
    `,

    "Probability": `
        <h3>Meaning</h3>
        <p>Probability measures how likely an event is to happen.</p>
        <h3>Formula</h3>
        <p>Probability = Favourable outcomes / Total possible outcomes.</p>
        <h3>Worked Example</h3>
        <p>A fair die has 6 faces. Probability of getting 4 = 1/6.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the probability of getting an even number on a die.</li>
            <li>Find the probability of getting a head when tossing a coin.</li>
        </ol>
    `,

    "Bearings and Distances": `
        <h3>Meaning</h3>
        <p>A bearing is the clockwise angle measured from north.</p>
        <h3>Important Facts</h3>
        <ul>
            <li>Bearings are measured in degrees.</li>
            <li>They are written using three digits.</li>
            <li>East is 090° and South is 180°.</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>What is the bearing of East?</li>
            <li>What is the bearing of West?</li>
        </ol>
    `,

    "Vectors": `
        <h3>Meaning</h3>
        <p>A vector is a quantity that has both magnitude and direction.</p>
        <h3>Example</h3>
        <p>Velocity and displacement are examples of vectors.</p>
        <h3>Practice</h3>
        <ol>
            <li>Define a vector.</li>
            <li>Give two examples of vector quantities.</li>
        </ol>
       `,

    "Statistics": `
        <h3>Meaning</h3>
        <p>Statistics involves collecting, organising and interpreting data.</p>
        <h3>Range</h3>
        <p>Range = Highest value - Lowest value.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the range of 4, 8, 10, 15, 20.</li>
            <li>Find the median of 3, 5, 7, 9, 11.</li>
        </ol>
      `,

    "Differentiation": `
        <h3>Meaning</h3>
        <p>Differentiation is the process of finding the derivative of a function.</p>
        <h3>Power Rule</h3>
        <p>If y = xⁿ, then dy/dx = nxⁿ⁻¹.</p>
        <h3>Worked Example</h3>
        <p>Differentiate y = 3x² + 4x.</p>
        <p><strong>Answer: dy/dx = 6x + 4.</strong></p>
        <h3>Practice</h3>
        <ol>
            <li>Differentiate y = 5x³.</li>
            <li>Differentiate y = 4x² + 7x.</li>
        </ol>
    `,

    "Integration": `
        <h3>Meaning</h3>
        <p>Integration is the reverse process of differentiation.</p>
        <h3>Power Rule</h3>
        <p>∫xⁿ dx = xⁿ⁺¹/(n+1) + C.</p>
        <h3>Worked Example</h3>
        <p>Find ∫3x² dx.</p>
        <p><strong>Answer: x³ + C.</strong></p>
        <h3>Practice</h3>
        <ol>
            <li>Integrate 4x³.</li>
            <li>Integrate 6x.</li>
        </ol>
    `,

    "Advanced Trigonometry": `
        <h3>Trigonometric Identities</h3>
        <p>sin²θ + cos²θ = 1.</p>
        <p>tan θ = sin θ / cos θ.</p>
        <h3>Example</h3>
        <p>If sin θ = 3/5 and θ is acute, cos θ = 4/5.</p>
        <h3>Practice</h3>
        <ol>
            <li>State the identity involving sin²θ and cos²θ.</li>
            <li>Find tan θ if sin θ = 3/5 and cos θ = 4/5.</li>
        </ol>
    `,

    "Permutations and Combinations": `
        <h3>Meaning</h3>
        <p>Permutation is arrangement, while combination is selection.</p>
        <h3>Formulae</h3>
        <p>ⁿPᵣ = n!/(n-r)!</p>
        <p>ⁿCᵣ = n!/[r!(n-r)!]</p>
        <h3>Example</h3>
        <p>⁵C₂ = 5!/(2!3!) = 10.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find ⁴P₂.</li>
            <li>Find ⁶C₂.</li>
        </ol>
    `,

    "Probability Distributions": `
        <h3>Meaning</h3>
        <p>A probability distribution shows the probabilities of possible outcomes of a random variable.</p>
        <h3>Important Rule</h3>
        <p>The sum of all probabilities is 1.</p>
        <h3>Practice</h3>
        <ol>
            <li>What is a probability distribution?</li>
            <li>What is the sum of all probabilities in a distribution?</li>
        </ol>
    `,

    "Advanced Coordinate Geometry": `
        <h3>Distance Formula</h3>
        <p>d = √[(x₂-x₁)² + (y₂-y₁)²]</p>
        <h3>Worked Example</h3>
        <p>Find the distance between (1, 2) and (4, 6).</p>
        <p>d = √(9 + 16) = √25 = 5.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the distance between (0, 0) and (3, 4).</li>
            <li>Find the midpoint of (2, 4) and (8, 10).</li>
        </ol>
    `,

    "Circle Theorems": `
        <h3>Important Theorems</h3>
        <ul>
            <li>Angles in the same segment are equal.</li>
            <li>Angle in a semicircle is 90°.</li>
            <li>Opposite angles of a cyclic quadrilateral add up to 180°.</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>What is the angle in a semicircle?</li>
            <li>If one angle of a cyclic quadrilateral is 110°, find its opposite angle.</li>
        </ol>
    `,

    "Mensuration of Solids": `
        <h3>Meaning</h3>
        <p>Mensuration of solids deals with surface areas and volumes of three-dimensional shapes.</p>
        <h3>Important Formulae</h3>
        <p>Volume of a cube = side³.</p>
        <p>Volume of a cuboid = length × breadth × height.</p>
        <p>Volume of a cylinder = πr²h.</p>
        <h3>Practice</h3>
        <ol>
            <li>Find the volume of a cube of side 4 cm.</li>
            <li>Find the volume of a cuboid measuring 5 cm × 3 cm × 2 cm.</li>
        </ol>
    `,

    "Linear Programming": `
        <h3>Meaning</h3>
        <p>Linear programming is used to find the best possible outcome under given restrictions.</p>
        <h3>Important Terms</h3>
        <ul>
            <li>Objective function</li>
            <li>Constraints</li>
            <li>Feasible region</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>What is an objective function?</li>
            <li>What are constraints?</li>
        </ol>
    `,

    "Statistics and Data Analysis": `
        <h3>Meaning</h3>
        <p>Data analysis involves examining and interpreting collected information.</p>
        <h3>Important Measures</h3>
        <ul>
            <li>Mean</li>
            <li>Median</li>
            <li>Mode</li>
            <li>Variance</li>
            <li>Standard deviation</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>Find the mean of 4, 6, 8, 10.</li>
            <li>Find the range of 5, 9, 12, 20.</li>
        </ol>
    `,

    "WAEC and NECO Revision": `
        <h3>Examination Preparation</h3>
        <p>This revision section covers important SS3 Mathematics topics.</p>
        <h3>Revision Areas</h3>
        <ul>
            <li>Algebra</li>
            <li>Trigonometry</li>
            <li>Calculus</li>
            <li>Statistics</li>
            <li>Geometry</li>
            <li>Probability</li>
        </ul>
        <h3>Practice</h3>
        <ol>
            <li>Solve 2x + 7 = 19.</li>
            <li>Differentiate y = 4x².</li>
            <li>Find the mean of 5, 7, 9, 11.</li>
        </ol>
    `
};

// OPEN MATHEMATICS LESSON
window.openMathLesson = function() {

    const topic = window.selectedMathTopic;

    document.getElementById("mathLessonsContainer").style.display = "none";

    document.getElementById("mathLessonViewer").style.display = "block";

    document.getElementById("mathLessonTitle").textContent = topic;

   document.getElementById("mathLessonContent").innerHTML =
    mathLessonLibrary[topic] || `
        <h3>${topic}</h3>
        <p>This lesson is being prepared. Please check back soon.</p>
    `;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// CLOSE MATHEMATICS LESSON
window.closeMathLesson = function() {

    document.getElementById("mathLessonViewer").style.display = "none";

    document.getElementById("mathLessonsContainer").style.display = "grid";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// WORLDWISE MATHEMATICS PRACTICE QUESTIONS

const mathPracticeQuestions = {

    SS1: [
        {
            question: "Convert 1010₂ to base 10.",
            answer: "10",
            explanation: "8 + 0 + 2 + 0 = 10."
        },
        {
            question: "Simplify 4x + 3x.",
            answer: "7x",
            explanation: "Add like terms: 4x + 3x = 7x."
        },
        {
            question: "Solve x + 5 = 13.",
            answer: "8",
            explanation: "x = 13 - 5 = 8."
        },
      {
    question: "Convert 25₁₀ to base 2.",
    answer: "11001",
    explanation: "25 in base 10 is 11001 in base 2."
},
{
    question: "Simplify 5a + 3a - 2a.",
    answer: "6a",
    explanation: "5a + 3a - 2a = 6a."
},
{
    question: "Solve 3x = 21.",
    answer: "7",
    explanation: "Divide both sides by 3."
},
{
    question: "Find the LCM of 6 and 8.",
    answer: "24",
    explanation: "The lowest common multiple is 24."
},
{
    question: "Express 0.75 as a fraction in its simplest form.",
    answer: "3/4",
    explanation: "0.75 = 75/100 = 3/4."
},
     {
    question: "Convert 1101₂ to base 10.",
    answer: "13",
    explanation: "8 + 4 + 0 + 1 = 13."
},
{
    question: "Simplify 8x - 3x + 2x.",
    answer: "7x",
    explanation: "8x - 3x + 2x = 7x."
},
{
    question: "Solve 5x = 45.",
    answer: "9",
    explanation: "Divide both sides by 5."
},
{
    question: "Find the HCF of 18 and 24.",
    answer: "6",
    explanation: "The highest common factor is 6."
},
{
    question: "Express 3/5 as a percentage.",
    answer: "60%",
    explanation: "3/5 × 100 = 60%."
},
{
    question: "Find 15% of 200.",
    answer: "30",
    explanation: "15/100 × 200 = 30."
},
{
    question: "Evaluate 2³ × 2².",
    answer: "32",
    explanation: "2⁵ = 32."
},
{
    question: "Find the perimeter of a square of side 6 cm.",
    answer: "24 cm",
    explanation: "Perimeter = 4 × 6 = 24 cm."
},
{
    question: "Find the area of a rectangle of length 8 cm and width 5 cm.",
    answer: "40 cm²",
    explanation: "Area = length × width = 40 cm²."
},
{
    question: "Solve 2x + 4 = 14.",
    answer: "5",
    explanation: "2x = 10, so x = 5."
},
{
    question: "Convert 0.4 to a fraction in its simplest form.",
    answer: "2/5",
    explanation: "0.4 = 4/10 = 2/5."
},
{
    question: "Find the next number: 2, 4, 6, 8, ...",
    answer: "10",
    explanation: "Add 2 to each term."
},
{
    question: "Evaluate 7².",
    answer: "49",
    explanation: "7 × 7 = 49."
},
{
    question: "Find the average of 4, 6, 8 and 10.",
    answer: "7",
    explanation: "28 ÷ 4 = 7."
},
{
    question: "How many degrees are in a right angle?",
    answer: "90",
    explanation: "A right angle measures 90 degrees."
},
{
    question: "Find the complement of 35°.",
    answer: "55",
    explanation: "90° - 35° = 55°."
},
{
    question: "Simplify 12a ÷ 3.",
    answer: "4a",
    explanation: "12a ÷ 3 = 4a."
},
{
    question: "Evaluate 100 ÷ 4 + 5.",
    answer: "30",
    explanation: "25 + 5 = 30."
},
{
    question: "Find the LCM of 5 and 7.",
    answer: "35",
    explanation: "The lowest common multiple is 35."
},
{
    question: "Convert 2.5 km to metres.",
    answer: "2500",
    explanation: "2.5 × 1000 = 2500 metres."
},
      {
    question: "Convert 10111₂ to base 10.",
    answer: "23",
    explanation: "16 + 4 + 2 + 1 = 23."
},
{
    question: "Simplify 9y + 4y - 6y.",
    answer: "7y",
    explanation: "9y + 4y - 6y = 7y."
},
{
    question: "Solve 4x - 8 = 20.",
    answer: "7",
    explanation: "4x = 28, so x = 7."
},
{
    question: "Find the HCF of 36 and 48.",
    answer: "12",
    explanation: "12 is the highest common factor."
},
{
    question: "Express 0.35 as a percentage.",
    answer: "35%",
    explanation: "0.35 × 100 = 35%."
},
{
    question: "Find 25% of 360.",
    answer: "90",
    explanation: "25/100 × 360 = 90."
},
{
    question: "Evaluate 3² × 3³.",
    answer: "243",
    explanation: "3⁵ = 243."
},
{
    question: "Find the perimeter of a rectangle with length 12 cm and width 7 cm.",
    answer: "38 cm",
    explanation: "2(12 + 7) = 38 cm."
},
{
    question: "Find the area of a square with side 9 cm.",
    answer: "81 cm²",
    explanation: "9 × 9 = 81 cm²."
},
{
    question: "Solve 3x + 7 = 25.",
    answer: "6",
    explanation: "3x = 18, so x = 6."
},
{
    question: "Convert 0.625 to a fraction in its simplest form.",
    answer: "5/8",
    explanation: "625/1000 = 5/8."
},
{
    question: "Find the next term: 5, 10, 15, 20, ...",
    answer: "25",
    explanation: "Add 5 to each term."
},
{
    question: "Evaluate 12².",
    answer: "144",
    explanation: "12 × 12 = 144."
},
{
    question: "Find the mean of 3, 7, 9 and 13.",
    answer: "8",
    explanation: "32 ÷ 4 = 8."
},
{
    question: "Find the angle supplementary to 65°.",
    answer: "115",
    explanation: "180° - 65° = 115°."
},
{
    question: "Find the complement of 48°.",
    answer: "42",
    explanation: "90° - 48° = 42°."
},
{
    question: "Simplify 15a ÷ 5.",
    answer: "3a",
    explanation: "15a ÷ 5 = 3a."
},
{
    question: "Evaluate 48 ÷ 6 × 3.",
    answer: "24",
    explanation: "8 × 3 = 24."
},
{
    question: "Find the LCM of 8 and 12.",
    answer: "24",
    explanation: "24 is the smallest common multiple."
},
{
    question: "Convert 3.2 metres to centimetres.",
    answer: "320",
    explanation: "3.2 × 100 = 320 cm."
},
      {
    question: "Convert 11100₂ to base 10.",
    answer: "28",
    explanation: "16 + 8 + 4 = 28."
},
{
    question: "Simplify 7a + 5b - 3a + 2b.",
    answer: "4a + 7b",
    explanation: "Collect like terms."
},
{
    question: "Solve 6x - 5 = 31.",
    answer: "6",
    explanation: "6x = 36, so x = 6."
},
{
    question: "Find the HCF of 42 and 56.",
    answer: "14",
    explanation: "14 is the highest common factor."
},
{
    question: "Express 3/8 as a percentage.",
    answer: "37.5%",
    explanation: "3/8 × 100 = 37.5%."
},
{
    question: "Find 12% of 250.",
    answer: "30",
    explanation: "12/100 × 250 = 30."
},
{
    question: "Evaluate 5³.",
    answer: "125",
    explanation: "5 × 5 × 5 = 125."
},
{
    question: "Find the perimeter of a square of side 11 cm.",
    answer: "44 cm",
    explanation: "4 × 11 = 44 cm."
},
{
    question: "Find the area of a triangle with base 10 cm and height 8 cm.",
    answer: "40 cm²",
    explanation: "Area = 1/2 × 10 × 8 = 40 cm²."
},
{
    question: "Solve 5x + 10 = 40.",
    answer: "6",
    explanation: "5x = 30, so x = 6."
},
{
    question: "Convert 0.125 to a fraction in its simplest form.",
    answer: "1/8",
    explanation: "0.125 = 125/1000 = 1/8."
},
{
    question: "Find the next term: 3, 6, 12, 24, ...",
    answer: "48",
    explanation: "Multiply each term by 2."
},
{
    question: "Evaluate 15².",
    answer: "225",
    explanation: "15 × 15 = 225."
},
{
    question: "Find the mean of 6, 8, 10, 12 and 14.",
    answer: "10",
    explanation: "50 ÷ 5 = 10."
},
{
    question: "Find the angle supplementary to 120°.",
    answer: "60",
    explanation: "180° - 120° = 60°."
},
{
    question: "Find the complement of 27°.",
    answer: "63",
    explanation: "90° - 27° = 63°."
},
{
    question: "Simplify 24x ÷ 6.",
    answer: "4x",
    explanation: "24x ÷ 6 = 4x."
},
{
    question: "Evaluate 72 ÷ 8 + 6.",
    answer: "15",
    explanation: "9 + 6 = 15."
},
{
    question: "Find the LCM of 9 and 15.",
    answer: "45",
    explanation: "45 is the smallest common multiple."
},
{
    question: "Convert 4.5 kilometres to metres.",
    answer: "4500",
    explanation: "4.5 × 1000 = 4500 metres."
},
      {
    question: "Convert 100101₂ to base 10.",
    answer: "37",
    explanation: "32 + 4 + 1 = 37."
},
{
    question: "Simplify 8p - 3q + 4p + 5q.",
    answer: "12p + 2q",
    explanation: "Collect like terms."
},
{
    question: "Solve 7x + 3 = 52.",
    answer: "7",
    explanation: "7x = 49, so x = 7."
},
{
    question: "Find the HCF of 54 and 72.",
    answer: "18",
    explanation: "18 is the highest common factor."
},
{
    question: "Express 7/20 as a percentage.",
    answer: "35%",
    explanation: "7/20 × 100 = 35%."
},
{
    question: "Find 18% of 300.",
    answer: "54",
    explanation: "18/100 × 300 = 54."
},
{
    question: "Evaluate 4³ + 2³.",
    answer: "72",
    explanation: "64 + 8 = 72."
},
{
    question: "Find the perimeter of a rectangle measuring 15 cm by 9 cm.",
    answer: "48 cm",
    explanation: "2(15 + 9) = 48 cm."
},
{
    question: "Find the area of a triangle with base 14 cm and height 6 cm.",
    answer: "42 cm²",
    explanation: "1/2 × 14 × 6 = 42 cm²."
},
{
    question: "Solve 8x - 12 = 44.",
    answer: "7",
    explanation: "8x = 56, so x = 7."
},
{
    question: "Convert 0.875 to a fraction in its simplest form.",
    answer: "7/8",
    explanation: "875/1000 = 7/8."
},
{
    question: "Find the next term: 2, 6, 18, 54, ...",
    answer: "162",
    explanation: "Multiply each term by 3."
},
{
    question: "Evaluate 18².",
    answer: "324",
    explanation: "18 × 18 = 324."
},
{
    question: "Find the mean of 12, 14, 16, 18 and 20.",
    answer: "16",
    explanation: "80 ÷ 5 = 16."
},
{
    question: "Find the supplementary angle of 145°.",
    answer: "35",
    explanation: "180° - 145° = 35°."
},
{
    question: "Find the complement of 56°.",
    answer: "34",
    explanation: "90° - 56° = 34°."
},
{
    question: "Simplify 36m ÷ 9.",
    answer: "4m",
    explanation: "36m ÷ 9 = 4m."
},
{
    question: "Evaluate 100 - 8 × 7.",
    answer: "44",
    explanation: "100 - 56 = 44."
},
{
    question: "Find the LCM of 12 and 18.",
    answer: "36",
    explanation: "36 is the smallest common multiple."
},
{
    question: "Convert 7500 metres to kilometres.",
    answer: "7.5",
    explanation: "7500 ÷ 1000 = 7.5 km."
},
      {
    question: "Convert 11010₂ to base 10.",
    answer: "26",
    explanation: "16 + 8 + 2 = 26."
},
{
    question: "Simplify 6x + 4y - 2x + 3y.",
    answer: "4x + 7y",
    explanation: "Collect like terms."
},
{
    question: "Solve 9x - 4 = 50.",
    answer: "6",
    explanation: "9x = 54, so x = 6."
},
{
    question: "Find the HCF of 60 and 84.",
    answer: "12",
    explanation: "12 is the highest common factor."
},
{
    question: "Express 5/16 as a decimal.",
    answer: "0.3125",
    explanation: "5 ÷ 16 = 0.3125."
},
{
    question: "Find 35% of 400.",
    answer: "140",
    explanation: "35/100 × 400 = 140."
},
{
    question: "Evaluate 6² + 4².",
    answer: "52",
    explanation: "36 + 16 = 52."
},
{
    question: "Find the area of a rectangle measuring 13 cm by 7 cm.",
    answer: "91 cm²",
    explanation: "13 × 7 = 91 cm²."
},
{
    question: "Solve 4(x + 2) = 28.",
    answer: "5",
    explanation: "x + 2 = 7, so x = 5."
},
{
    question: "Find the next term: 1, 4, 9, 16, 25, ...",
    answer: "36",
    explanation: "These are square numbers: 6² = 36."
},
{
    question: "Find the mean of 10, 15, 20, 25 and 30.",
    answer: "20",
    explanation: "100 ÷ 5 = 20."
},
{
    question: "A triangle has angles 50° and 60°. Find the third angle.",
    answer: "70",
    explanation: "180° - (50° + 60°) = 70°."
}
    ],

    SS2: [
        {
            question: "Solve x² - 5x + 6 = 0. Give the smaller root.",
            answer: "2",
            explanation: "(x - 2)(x - 3) = 0. The smaller root is 2."
        },
        {
            question: "Find the gradient between (1, 2) and (3, 6).",
            answer: "2",
            explanation: "Gradient = (6 - 2) / (3 - 1) = 2."
        },
        {
            question: "Find 20% of 150.",
            answer: "30",
            explanation: "20/100 × 150 = 30."
        },
      {
    question: "Solve x² - 7x + 12 = 0. Give the smaller root.",
    answer: "3",
    explanation: "(x - 3)(x - 4) = 0."
},
{
    question: "Find the simple interest on ₦5000 at 10% for 2 years.",
    answer: "1000",
    explanation: "SI = (5000 × 10 × 2) / 100 = 1000."
},
{
    question: "Evaluate √144.",
    answer: "12",
    explanation: "12 × 12 = 144."
},
{
    question: "Find the next term: 3, 6, 9, 12, ...",
    answer: "15",
    explanation: "Add 3 to get the next term."
},
{
    question: "Find the gradient of y = 4x + 5.",
    answer: "4",
    explanation: "The gradient is the coefficient of x."
},
      {
    question: "Solve x² - 9x + 20 = 0. Give the smaller root.",
    answer: "4",
    explanation: "(x - 4)(x - 5) = 0."
},
{
    question: "Simplify (2x + 3) + (4x - 5).",
    answer: "6x - 2",
    explanation: "Collect like terms."
},
{
    question: "Find the gradient of the line joining (2, 3) and (4, 9).",
    answer: "3",
    explanation: "(9 - 3) / (4 - 2) = 3."
},
{
    question: "Evaluate √225.",
    answer: "15",
    explanation: "15 × 15 = 225."
},
{
    question: "Find the 10th term of the sequence 3, 7, 11, 15, ...",
    answer: "39",
    explanation: "Tₙ = 3 + (n - 1)4 = 39."
},
{
    question: "Solve 2x + 3y = 12 and x = 3. Find y.",
    answer: "2",
    explanation: "6 + 3y = 12, so y = 2."
},
{
    question: "Find 15% of 800.",
    answer: "120",
    explanation: "0.15 × 800 = 120."
},
{
    question: "Factorise x² + 7x + 12.",
    answer: "(x + 3)(x + 4)",
    explanation: "3 and 4 multiply to 12 and add to 7."
},
{
    question: "Evaluate 2⁵ × 2².",
    answer: "128",
    explanation: "2⁷ = 128."
},
{
    question: "Find the distance between (0, 0) and (3, 4).",
    answer: "5",
    explanation: "√(3² + 4²) = 5."
},
{
    question: "Find the sum of the first 10 terms of 2, 4, 6, 8, ...",
    answer: "110",
    explanation: "S₁₀ = 10/2 × (2 + 20) = 110."
},
{
    question: "Solve x² - 16 = 0. Give the positive root.",
    answer: "4",
    explanation: "x² = 16, so x = ±4."
},
{
    question: "Find the simple interest on ₦12,000 at 5% for 3 years.",
    answer: "1800",
    explanation: "SI = (12000 × 5 × 3) / 100 = 1800."
},
{
    question: "Evaluate log₁₀ 1000.",
    answer: "3",
    explanation: "10³ = 1000."
},
{
    question: "Find the third angle of a triangle with angles 45° and 75°.",
    answer: "60",
    explanation: "180° - 120° = 60°."
},
{
    question: "If y varies directly as x and y = 12 when x = 4, find y when x = 7.",
    answer: "21",
    explanation: "y = 3x, therefore y = 21."
},
{
    question: "Find the median of 3, 5, 7, 9, 11.",
    answer: "7",
    explanation: "The middle value is 7."
},
{
    question: "Simplify √50.",
    answer: "5√2",
    explanation: "√50 = √(25 × 2) = 5√2."
},
{
    question: "Find the probability of getting an even number when a fair die is thrown.",
    answer: "1/2",
    explanation: "Three even outcomes out of six."
},
{
    question: "Find the gradient of y = 5x - 8.",
    answer: "5",
    explanation: "The coefficient of x is the gradient."
},
      {
    question: "Solve x² - 8x + 15 = 0. Give the smaller root.",
    answer: "3",
    explanation: "(x - 3)(x - 5) = 0."
},
{
    question: "Expand 3(2x + 5).",
    answer: "6x + 15",
    explanation: "Multiply each term by 3."
},
{
    question: "Find the gradient between (1, 4) and (3, 10).",
    answer: "3",
    explanation: "(10 - 4) / (3 - 1) = 3."
},
{
    question: "Evaluate √324.",
    answer: "18",
    explanation: "18 × 18 = 324."
},
{
    question: "Find the 8th term of 5, 9, 13, 17, ...",
    answer: "33",
    explanation: "T₈ = 5 + 7 × 4 = 33."
},
{
    question: "Solve 3x + y = 14 when x = 4. Find y.",
    answer: "2",
    explanation: "12 + y = 14, so y = 2."
},
{
    question: "Find 12.5% of 640.",
    answer: "80",
    explanation: "0.125 × 640 = 80."
},
{
    question: "Factorise x² + 9x + 20.",
    answer: "(x + 4)(x + 5)",
    explanation: "4 and 5 multiply to 20 and add to 9."
},
{
    question: "Evaluate 3⁴ × 3².",
    answer: "729",
    explanation: "3⁶ = 729."
},
{
    question: "Find the distance between (1, 2) and (4, 6).",
    answer: "5",
    explanation: "√(3² + 4²) = 5."
},
{
    question: "Find the sum of the first 8 terms of 3, 6, 9, 12, ...",
    answer: "108",
    explanation: "S₈ = 8/2 × (3 + 24) = 108."
},
{
    question: "Solve x² - 25 = 0. Give the positive root.",
    answer: "5",
    explanation: "x² = 25, so x = ±5."
},
{
    question: "Find the simple interest on ₦8,000 at 6% for 2 years.",
    answer: "960",
    explanation: "SI = (8000 × 6 × 2) / 100 = 960."
},
{
    question: "Evaluate log₁₀ 10000.",
    answer: "4",
    explanation: "10⁴ = 10000."
},
{
    question: "Find the third angle of a triangle with angles 35° and 85°.",
    answer: "60",
    explanation: "180° - 120° = 60°."
},
{
    question: "If y varies directly as x and y = 20 when x = 5, find y when x = 8.",
    answer: "32",
    explanation: "y = 4x, therefore y = 32."
},
{
    question: "Find the median of 4, 8, 10, 12, 16.",
    answer: "10",
    explanation: "The middle value is 10."
},
{
    question: "Simplify √72.",
    answer: "6√2",
    explanation: "√72 = √(36 × 2) = 6√2."
},
{
    question: "A fair die is thrown. Find the probability of getting a number greater than 4.",
    answer: "1/3",
    explanation: "Two favourable outcomes out of six."
},
{
    question: "Find the gradient of y = 7x + 3.",
    answer: "7",
    explanation: "The coefficient of x is the gradient."
},
      {
    question: "Solve x² - 11x + 30 = 0. Give the smaller root.",
    answer: "5",
    explanation: "(x - 5)(x - 6) = 0."
},
{
    question: "Expand (x + 3)(x + 4).",
    answer: "x² + 7x + 12",
    explanation: "Multiply each term and collect like terms."
},
{
    question: "Find the gradient between (2, 5) and (6, 13).",
    answer: "2",
    explanation: "(13 - 5) / (6 - 2) = 2."
},
{
    question: "Evaluate √400.",
    answer: "20",
    explanation: "20 × 20 = 400."
},
{
    question: "Find the 12th term of 2, 5, 8, 11, ...",
    answer: "35",
    explanation: "T₁₂ = 2 + 11 × 3 = 35."
},
{
    question: "Solve 2x + 3y = 13 when x = 2. Find y.",
    answer: "3",
    explanation: "4 + 3y = 13, so y = 3."
},
{
    question: "Find 18% of 500.",
    answer: "90",
    explanation: "18/100 × 500 = 90."
},
{
    question: "Factorise x² - 7x + 12.",
    answer: "(x - 3)(x - 4)",
    explanation: "-3 and -4 multiply to 12 and add to -7."
},
{
    question: "Evaluate 2⁴ × 2³.",
    answer: "128",
    explanation: "2⁷ = 128."
},
{
    question: "Find the distance between (2, 1) and (5, 5).",
    answer: "5",
    explanation: "√(3² + 4²) = 5."
},
{
    question: "Find the sum of the first 10 terms of 4, 8, 12, 16, ...",
    answer: "220",
    explanation: "S₁₀ = 10/2 × (4 + 40) = 220."
},
{
    question: "Solve x² - 49 = 0. Give the positive root.",
    answer: "7",
    explanation: "x² = 49, so x = ±7."
},
{
    question: "Find the simple interest on ₦15,000 at 8% for 2 years.",
    answer: "2400",
    explanation: "SI = (15000 × 8 × 2) / 100 = 2400."
},
{
    question: "Evaluate log₁₀ 100000.",
    answer: "5",
    explanation: "10⁵ = 100000."
},
{
    question: "Find the third angle of a triangle with angles 72° and 48°.",
    answer: "60",
    explanation: "180° - 120° = 60°."
},
{
    question: "If y varies directly as x and y = 18 when x = 6, find y when x = 10.",
    answer: "30",
    explanation: "y = 3x, therefore y = 30."
},
{
    question: "Find the median of 6, 9, 12, 15, 18.",
    answer: "12",
    explanation: "The middle value is 12."
},
{
    question: "Simplify √98.",
    answer: "7√2",
    explanation: "√98 = √(49 × 2) = 7√2."
},
{
    question: "A fair die is thrown. Find the probability of getting a number less than 3.",
    answer: "1/3",
    explanation: "Two favourable outcomes out of six."
},
{
    question: "Find the gradient of y = 9x - 4.",
    answer: "9",
    explanation: "The coefficient of x is the gradient."
},
      {
    question: "Solve x² - 13x + 42 = 0. Give the smaller root.",
    answer: "6",
    explanation: "(x - 6)(x - 7) = 0."
},
{
    question: "Expand (2x + 3)(x + 5).",
    answer: "2x² + 13x + 15",
    explanation: "Multiply each term and collect like terms."
},
{
    question: "Find the gradient between (3, 4) and (7, 16).",
    answer: "3",
    explanation: "(16 - 4) / (7 - 3) = 3."
},
{
    question: "Evaluate √529.",
    answer: "23",
    explanation: "23 × 23 = 529."
},
{
    question: "Find the 15th term of 4, 7, 10, 13, ...",
    answer: "46",
    explanation: "T₁₅ = 4 + 14 × 3 = 46."
},
{
    question: "Solve 3x + 2y = 16 when x = 4. Find y.",
    answer: "2",
    explanation: "12 + 2y = 16, so y = 2."
},
{
    question: "Find 22% of 450.",
    answer: "99",
    explanation: "22/100 × 450 = 99."
},
{
    question: "Factorise x² - 9x + 20.",
    answer: "(x - 4)(x - 5)",
    explanation: "-4 and -5 add to -9 and multiply to 20."
},
{
    question: "Evaluate 5³ × 5².",
    answer: "3125",
    explanation: "5⁵ = 3125."
},
{
    question: "Find the distance between (1, 1) and (7, 9).",
    answer: "10",
    explanation: "√(6² + 8²) = 10."
},
{
    question: "Find the sum of the first 12 terms of 2, 4, 6, 8, ...",
    answer: "156",
    explanation: "S₁₂ = 12/2 × (2 + 24) = 156."
},
{
    question: "Solve x² - 64 = 0. Give the positive root.",
    answer: "8",
    explanation: "x² = 64, so x = ±8."
},
{
    question: "Find the simple interest on ₦20,000 at 7% for 3 years.",
    answer: "4200",
    explanation: "SI = (20000 × 7 × 3) / 100 = 4200."
},
{
    question: "Evaluate log₁₀ 1000000.",
    answer: "6",
    explanation: "10⁶ = 1000000."
},
{
    question: "Find the third angle of a triangle with angles 38° and 92°.",
    answer: "50",
    explanation: "180° - 130° = 50°."
},
{
    question: "If y varies directly as x and y = 24 when x = 8, find y when x = 12.",
    answer: "36",
    explanation: "y = 3x, so y = 36."
},
{
    question: "Find the median of 5, 8, 11, 14, 17.",
    answer: "11",
    explanation: "The middle value is 11."
},
{
    question: "Simplify √128.",
    answer: "8√2",
    explanation: "√128 = √(64 × 2) = 8√2."
},
{
    question: "A fair die is thrown. Find the probability of getting a number divisible by 3.",
    answer: "1/3",
    explanation: "There are two favourable outcomes: 3 and 6."
},
{
    question: "Find the gradient of y = 12x + 7.",
    answer: "12",
    explanation: "The coefficient of x is the gradient."
},
      {
    question: "Solve x² - 10x + 21 = 0. Give the smaller root.",
    answer: "3",
    explanation: "(x - 3)(x - 7) = 0."
},
{
    question: "Expand (3x - 2)(x + 4).",
    answer: "3x² + 10x - 8",
    explanation: "Multiply each term and collect like terms."
},
{
    question: "Find the gradient between (1, 3) and (5, 15).",
    answer: "3",
    explanation: "(15 - 3) / (5 - 1) = 3."
},
{
    question: "Evaluate √576.",
    answer: "24",
    explanation: "24 × 24 = 576."
},
{
    question: "Find the 20th term of 3, 6, 9, 12, ...",
    answer: "60",
    explanation: "T₂₀ = 3 + 19 × 3 = 60."
},
{
    question: "Solve 4x + 3y = 25 when x = 4. Find y.",
    answer: "3",
    explanation: "16 + 3y = 25, so y = 3."
},
{
    question: "Find 16% of 750.",
    answer: "120",
    explanation: "16/100 × 750 = 120."
},
{
    question: "Factorise x² - 11x + 30.",
    answer: "(x - 5)(x - 6)",
    explanation: "-5 and -6 add to -11 and multiply to 30."
},
{
    question: "Evaluate 4³ × 4².",
    answer: "1024",
    explanation: "4⁵ = 1024."
},
{
    question: "Find the distance between (2, 3) and (8, 11).",
    answer: "10",
    explanation: "√(6² + 8²) = 10."
},
{
    question: "Find the sum of the first 15 terms of 1, 3, 5, 7, ...",
    answer: "225",
    explanation: "S₁₅ = 15/2 × (1 + 29) = 225."
},
{
    question: "A triangle has angles 65° and 55°. Find the third angle.",
    answer: "60",
    explanation: "180° - (65° + 55°) = 60°."
}
    ],

    SS3: [
        {
            question: "Differentiate y = 3x².",
            answer: "6x",
            explanation: "Using the power rule, dy/dx = 6x."
        },
        {
            question: "Integrate 4x³.",
            answer: "x⁴ + C",
            explanation: "Increase the power by one and divide by the new power."
        },
        {
            question: "Find the mean of 4, 6, 8, 10.",
            answer: "7",
            explanation: "(4 + 6 + 8 + 10) / 4 = 7."
        },
      {
    question: "Differentiate y = 5x³.",
    answer: "15x²",
    explanation: "dy/dx = 5 × 3x² = 15x²."
},
{
    question: "Evaluate ∫ 6x dx.",
    answer: "3x² + C",
    explanation: "Increase the power and divide by the new power."
},
{
    question: "Find the mean of 5, 10, 15, 20, 25.",
    answer: "15",
    explanation: "75 ÷ 5 = 15."
},
{
    question: "Solve 2x + 6 = 20.",
    answer: "7",
    explanation: "2x = 14, therefore x = 7."
},
{
    question: "Find the probability of getting a head when a fair coin is tossed.",
    answer: "1/2",
    explanation: "There is one favourable outcome out of two."
},
      {
    question: "Differentiate y = 4x³.",
    answer: "12x²",
    explanation: "dy/dx = 4 × 3x² = 12x²."
},
{
    question: "Integrate 6x² with respect to x.",
    answer: "2x³ + C",
    explanation: "Increase the power by one and divide by the new power."
},
{
    question: "Solve 2x² - 8 = 0. Give the positive root.",
    answer: "2",
    explanation: "2x² = 8, so x² = 4 and x = 2."
},
{
    question: "Find the mean of 12, 15, 18, 21 and 24.",
    answer: "18",
    explanation: "90 ÷ 5 = 18."
},
{
    question: "Evaluate sin 30°.",
    answer: "0.5",
    explanation: "sin 30° = 1/2."
},
{
    question: "Evaluate cos 60°.",
    answer: "0.5",
    explanation: "cos 60° = 1/2."
},
{
    question: "Evaluate tan 45°.",
    answer: "1",
    explanation: "tan 45° = 1."
},
{
    question: "Find the determinant of the matrix [[2, 3], [1, 4]].",
    answer: "5",
    explanation: "(2 × 4) - (3 × 1) = 5."
},
{
    question: "Solve 3x - 7 = 14.",
    answer: "7",
    explanation: "3x = 21, so x = 7."
},
{
    question: "Find the probability of getting a head in one toss of a fair coin.",
    answer: "1/2",
    explanation: "One favourable outcome out of two."
},
{
    question: "Find the gradient of y = 3x² at x = 2.",
    answer: "12",
    explanation: "dy/dx = 6x; at x = 2, the gradient is 12."
},
{
    question: "Evaluate ∫ 8x³ dx.",
    answer: "2x⁴ + C",
    explanation: "Increase the power to 4 and divide by 4."
},
{
    question: "Solve x² - 9 = 0. Give the positive root.",
    answer: "3",
    explanation: "x² = 9, so x = ±3."
},
{
    question: "Find the median of 4, 7, 9, 12, 15, 18, 20.",
    answer: "12",
    explanation: "The middle value is 12."
},
{
    question: "Evaluate sin 90°.",
    answer: "1",
    explanation: "sin 90° = 1."
},
{
    question: "Evaluate cos 0°.",
    answer: "1",
    explanation: "cos 0° = 1."
},
{
    question: "Find the sum of the interior angles of a hexagon.",
    answer: "720",
    explanation: "(6 - 2) × 180° = 720°."
},
{
    question: "Differentiate y = 7x² + 3x.",
    answer: "14x + 3",
    explanation: "Differentiate each term separately."
},
{
    question: "Evaluate 5!.",
    answer: "120",
    explanation: "5 × 4 × 3 × 2 × 1 = 120."
},
{
    question: "Find the probability of rolling a 6 with a fair die.",
    answer: "1/6",
    explanation: "There is one favourable outcome out of six."
},
      {
    question: "Differentiate y = 6x⁴.",
    answer: "24x³",
    explanation: "dy/dx = 6 × 4x³ = 24x³."
},
{
    question: "Integrate 10x⁴ with respect to x.",
    answer: "2x⁵ + C",
    explanation: "Increase the power to 5 and divide by 5."
},
{
    question: "Solve x² - 16 = 0. Give the positive root.",
    answer: "4",
    explanation: "x² = 16, so the positive root is 4."
},
{
    question: "Find the range of 3, 8, 10, 15, 20.",
    answer: "17",
    explanation: "Range = 20 - 3 = 17."
},
{
    question: "Evaluate sin 0°.",
    answer: "0",
    explanation: "sin 0° = 0."
},
{
    question: "Evaluate cos 90°.",
    answer: "0",
    explanation: "cos 90° = 0."
},
{
    question: "Evaluate tan 60°.",
    answer: "√3",
    explanation: "tan 60° = √3."
},
{
    question: "Find the sum of the first 10 terms of 2, 4, 6, 8, ...",
    answer: "110",
    explanation: "S = 10/2 × (2 + 20) = 110."
},
{
    question: "Find the 8th term of 5, 10, 15, 20, ...",
    answer: "40",
    explanation: "The nth term is 5n. Therefore, 5 × 8 = 40."
},
{
    question: "Solve 5x + 3 = 28.",
    answer: "5",
    explanation: "5x = 25, so x = 5."
},
{
    question: "Find the area of a circle with radius 7 cm. Use π = 22/7.",
    answer: "154",
    explanation: "Area = πr² = 22/7 × 7 × 7 = 154 cm²."
},
{
    question: "Find the circumference of a circle with radius 7 cm. Use π = 22/7.",
    answer: "44",
    explanation: "Circumference = 2πr = 44 cm."
},
{
    question: "Evaluate 4³.",
    answer: "64",
    explanation: "4 × 4 × 4 = 64."
},
{
    question: "Find the value of 7P2.",
    answer: "42",
    explanation: "7P2 = 7 × 6 = 42."
},
{
    question: "Find the value of 5C2.",
    answer: "10",
    explanation: "5C2 = 5!/(2!3!) = 10."
},
{
    question: "Find the probability of getting an even number when rolling a fair die.",
    answer: "1/2",
    explanation: "There are three even numbers out of six possible outcomes."
},
{
    question: "Find the gradient of the line joining (2, 3) and (4, 7).",
    answer: "2",
    explanation: "Gradient = (7 - 3)/(4 - 2) = 2."
},
{
    question: "Differentiate y = 9x² - 4x.",
    answer: "18x - 4",
    explanation: "Differentiate each term separately."
},
{
    question: "Integrate 12x with respect to x.",
    answer: "6x² + C",
    explanation: "12x integrated gives 6x² + C."
},
{
    question: "Find the median of 2, 5, 8, 11, 14.",
    answer: "8",
    explanation: "The middle value is 8."
},
      {
    question: "Differentiate y = 8x³.",
    answer: "24x²",
    explanation: "dy/dx = 8 × 3x² = 24x²."
},
{
    question: "Integrate 15x² with respect to x.",
    answer: "5x³ + C",
    explanation: "Increase the power to 3 and divide by 3."
},
{
    question: "Solve 3x² - 27 = 0. Give the positive root.",
    answer: "3",
    explanation: "3x² = 27, so x² = 9 and x = 3."
},
{
    question: "Find the sum of the first 5 terms of 3, 6, 9, 12, ...",
    answer: "45",
    explanation: "3 + 6 + 9 + 12 + 15 = 45."
},
{
    question: "Evaluate 2⁵.",
    answer: "32",
    explanation: "2 × 2 × 2 × 2 × 2 = 32."
},
{
    question: "Find the square root of 225.",
    answer: "15",
    explanation: "15 × 15 = 225."
},
{
    question: "Find the volume of a cube with side 4 cm.",
    answer: "64",
    explanation: "Volume = 4³ = 64 cm³."
},
{
    question: "Find the total surface area of a cube with side 3 cm.",
    answer: "54",
    explanation: "Surface area = 6 × 3² = 54 cm²."
},
{
    question: "Solve 4x - 9 = 15.",
    answer: "6",
    explanation: "4x = 24, so x = 6."
},
{
    question: "Find the 10th term of 4, 8, 12, 16, ...",
    answer: "40",
    explanation: "The nth term is 4n. Therefore, 4 × 10 = 40."
},
{
    question: "Evaluate cos 30°.",
    answer: "√3/2",
    explanation: "cos 30° = √3/2."
},
{
    question: "Evaluate sin 60°.",
    answer: "√3/2",
    explanation: "sin 60° = √3/2."
},
{
    question: "Find the value of 6!.",
    answer: "720",
    explanation: "6 × 5 × 4 × 3 × 2 × 1 = 720."
},
{
    question: "Find the probability of getting a number greater than 4 when rolling a fair die.",
    answer: "1/3",
    explanation: "The favourable outcomes are 5 and 6: 2/6 = 1/3."
},
{
    question: "Find the mean of 6, 8, 10, 12 and 14.",
    answer: "10",
    explanation: "50 ÷ 5 = 10."
},
{
    question: "Find the gradient of y = 5x + 7.",
    answer: "5",
    explanation: "The coefficient of x is the gradient."
},
{
    question: "Differentiate y = 5x⁴ - 2x².",
    answer: "20x³ - 4x",
    explanation: "Differentiate each term using the power rule."
},
{
    question: "Integrate 9x² with respect to x.",
    answer: "3x³ + C",
    explanation: "Increase the power to 3 and divide by 3."
},
{
    question: "Find the area of a triangle with base 12 cm and height 8 cm.",
    answer: "48",
    explanation: "Area = 1/2 × 12 × 8 = 48 cm²."
},
{
    question: "Solve 2x + 11 = 25.",
    answer: "7",
    explanation: "2x = 14, so x = 7."
},
      {
    question: "Differentiate y = 7x⁵.",
    answer: "35x⁴",
    explanation: "dy/dx = 7 × 5x⁴ = 35x⁴."
},
{
    question: "Integrate 20x³ with respect to x.",
    answer: "5x⁴ + C",
    explanation: "Increase the power to 4 and divide by 4."
},
{
    question: "Solve x² - 25 = 0. Give the positive root.",
    answer: "5",
    explanation: "x² = 25, so the positive root is 5."
},
{
    question: "Find the sum of the first 8 terms of 2, 4, 6, 8, ...",
    answer: "72",
    explanation: "2 + 4 + 6 + 8 + 10 + 12 + 14 + 16 = 72."
},
{
    question: "Evaluate 3⁴.",
    answer: "81",
    explanation: "3 × 3 × 3 × 3 = 81."
},
{
    question: "Find the square root of 196.",
    answer: "14",
    explanation: "14 × 14 = 196."
},
{
    question: "Find the volume of a cylinder with radius 7 cm and height 5 cm. Use π = 22/7.",
    answer: "770",
    explanation: "Volume = πr²h = 22/7 × 49 × 5 = 770 cm³."
},
{
    question: "Find the area of a rectangle with length 15 cm and width 8 cm.",
    answer: "120",
    explanation: "Area = length × width = 15 × 8 = 120 cm²."
},
{
    question: "Solve 6x - 8 = 28.",
    answer: "6",
    explanation: "6x = 36, so x = 6."
},
{
    question: "Find the 12th term of 3, 6, 9, 12, ...",
    answer: "36",
    explanation: "The nth term is 3n. Therefore, 3 × 12 = 36."
},
{
    question: "Evaluate tan 30°.",
    answer: "1/√3",
    explanation: "tan 30° = 1/√3."
},
{
    question: "Evaluate sin 45°.",
    answer: "√2/2",
    explanation: "sin 45° = √2/2."
},
{
    question: "Find the value of 7!.",
    answer: "5040",
    explanation: "7 × 6 × 5 × 4 × 3 × 2 × 1 = 5040."
},
{
    question: "A bag contains 3 red balls and 5 blue balls. Find the probability of selecting a red ball.",
    answer: "3/8",
    explanation: "There are 3 red balls out of 8 balls."
},
{
    question: "Find the mean of 10, 20, 30 and 40.",
    answer: "25",
    explanation: "100 ÷ 4 = 25."
},
{
    question: "Find the gradient of the line y = 9x - 4.",
    answer: "9",
    explanation: "The coefficient of x is the gradient."
},
{
    question: "Differentiate y = 4x³ + 6x².",
    answer: "12x² + 12x",
    explanation: "Differentiate each term separately."
},
{
    question: "Integrate 16x³ with respect to x.",
    answer: "4x⁴ + C",
    explanation: "Increase the power to 4 and divide by 4."
},
{
    question: "Find the area of a triangle with base 10 cm and height 6 cm.",
    answer: "30",
    explanation: "Area = 1/2 × 10 × 6 = 30 cm²."
},
{
    question: "Solve 7x + 5 = 40.",
    answer: "5",
    explanation: "7x = 35, so x = 5."
},
      {
    question: "Differentiate y = 9x⁴.",
    answer: "36x³",
    explanation: "dy/dx = 9 × 4x³ = 36x³."
},
{
    question: "Integrate 18x² with respect to x.",
    answer: "6x³ + C",
    explanation: "Increase the power to 3 and divide by 3."
},
{
    question: "Solve x² - 36 = 0. Give the positive root.",
    answer: "6",
    explanation: "x² = 36, so the positive root is 6."
},
{
    question: "Find the sum of the first 6 terms of 5, 10, 15, 20, ...",
    answer: "105",
    explanation: "5 + 10 + 15 + 20 + 25 + 30 = 105."
},
{
    question: "Evaluate 4⁴.",
    answer: "256",
    explanation: "4 × 4 × 4 × 4 = 256."
},
{
    question: "Find the square root of 289.",
    answer: "17",
    explanation: "17 × 17 = 289."
},
{
    question: "Find the volume of a cube with side 5 cm.",
    answer: "125",
    explanation: "Volume = 5³ = 125 cm³."
},
{
    question: "Solve 8x - 12 = 36.",
    answer: "6",
    explanation: "8x = 48, so x = 6."
},
{
    question: "Evaluate cos 45°.",
    answer: "√2/2",
    explanation: "cos 45° = √2/2."
},
{
    question: "Find the value of 8!.",
    answer: "40320",
    explanation: "8 × 7 × 6 × 5 × 4 × 3 × 2 × 1 = 40320."
},
{
    question: "Find the probability of getting a multiple of 3 when rolling a fair die.",
    answer: "1/3",
    explanation: "The favourable outcomes are 3 and 6. Therefore, 2/6 = 1/3."
},
{
    question: "Differentiate y = 10x² + 5x.",
    answer: "20x + 5",
    explanation: "Differentiate each term separately."
}
    ]

};

let mathPracticeIndex = 0;
let mathPracticeScore = 0;

window.openMathPractice = function() {

    document.getElementById("selectedMathContent").style.display = "none";
    document.getElementById("mathematicsPractice").style.display = "block";

    document.getElementById("mathPracticeTitle").textContent =
        "✍️ " + window.selectedMathLevel + " MATHEMATICS PRACTICE";

    mathPracticeIndex = 0;
    mathPracticeScore = 0;

    showMathPracticeQuestion();

    window.scrollTo({ top: 0, behavior: "smooth" });
};

async function showMathPracticeQuestion() {
    const questions = mathPracticeQuestions[window.selectedMathLevel];    const container = document.getElementById("mathPracticeContainer");

    if (mathPracticeIndex >= questions.length) {

        const percentage = Math.round(
            (mathPracticeScore / questions.length) * 100
        );
// SAVE MATHEMATICS PRACTICE HISTORY

const mathHistory = JSON.parse(
    localStorage.getItem("worldwiseMathHistory") || "[]"
);

mathHistory.push({
    classLevel: window.selectedMathLevel,
    score: mathPracticeScore,
    total: questions.length,
    percentage: percentage,
    date: new Date().toLocaleString()
});

localStorage.setItem(
    "worldwiseMathHistory",
    JSON.stringify(mathHistory)
);
      // SAVE SCORE TO WORLDWISE LEADERBOARD

const { data: userData } = await db.auth.getUser();

if (userData.user) {

    const studentName =
        userData.user.user_metadata.full_name || "Student";

    const { error } = await db
        .from("math_leaderboard")
        .insert({
            user_id: userData.user.id,
            student_name: studentName,
            class_level: window.selectedMathLevel,
            score: mathPracticeScore,
            total_questions: questions.length,
            percentage: percentage
        });

    if (error) {
        console.error("Leaderboard error:", error.message);
    }
}
        container.innerHTML = `
            <div class="feature-card math-results">
                <h2>🏆 PRACTICE RESULTS</h2>
                <h3>🎉 Practice Completed!</h3>

                <div class="result-score">
                    ${mathPracticeScore} / ${questions.length}
                </div>

                <h2>${percentage}%</h2>

                <p>Correct Answers: ${mathPracticeScore}</p>
                <p>Incorrect Answers: ${questions.length - mathPracticeScore}</p>

                    <div class="performance-badge">
    ${
        percentage >= 80
        ? "🥇 GOLD BADGE"
        : percentage >= 60
        ? "🥈 SILVER BADGE"
        : "🥉 BRONZE BADGE"
    }
</div>
${percentage >= 80 ? `
    <button onclick="openMathCertificate()">
        🏆 Get Achievement Certificate
    </button>
` : ""}
<h3>${
    percentage >= 80
    ? "🏆 Excellent Performance!"
    : percentage >= 60
    ? "👏 Very Good Performance!"
    : "💪 Keep Practising!"
}</h3>

<button onclick="clearMathHistory()">
    🗑️ Clear History
</button>

<button onclick="closeMathPractice()">
    ← Back to Mathematics
</button>

<button onclick="openMathPractice()">
    🔄 Practise Again
</button>
            </div>
        `;

        return;
    }

    const item = questions[mathPracticeIndex];

    container.innerHTML = `
        <div class="feature-card">

            <h3>Question ${mathPracticeIndex + 1} of ${questions.length}</h3>

            <div class="math-progress">
                <div class="math-progress-bar"
                     style="width: ${((mathPracticeIndex + 1) / questions.length) * 100}%;">
                </div>
            </div>

            <p>${item.question}</p>

            <input type="text" id="mathPracticeAnswer"
                placeholder="Enter your answer">

            <button onclick="checkMathPracticeAnswer()">
                Submit Answer
            </button>

            <p id="mathPracticeFeedback"></p>

            <button id="nextMathPractice"
                onclick="nextMathPracticeQuestion()"
                style="display:none;">
                Next Question →
            </button>

        </div>
    `;
}

window.checkMathPracticeAnswer = function() {

    const questions = mathPracticeQuestions[window.selectedMathLevel];
    const item = questions[mathPracticeIndex];

    const answer = document.getElementById("mathPracticeAnswer").value.trim();
    const feedback = document.getElementById("mathPracticeFeedback");

    if (!answer) {
        feedback.textContent = "Please enter your answer.";
        return;
    }

    if (answer.toLowerCase() === item.answer.toLowerCase()) {

        mathPracticeScore++;
        feedback.innerHTML = "🎉 Correct! Well done!";

    } else {

        feedback.innerHTML =
            "❌ Not quite. Correct answer: " + item.answer +
            "<br>Explanation: " + item.explanation;
    }

    document.getElementById("mathPracticeAnswer").disabled = true;

    document.querySelector("#mathPracticeContainer button").disabled = true;

    document.getElementById("nextMathPractice").style.display = "inline-block";
};

window.nextMathPracticeQuestion = function() {

    mathPracticeIndex++;
    showMathPracticeQuestion();

};

window.closeMathPractice = function() {

    document.getElementById("mathematicsPractice").style.display = "none";
    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE MATHEMATICS PRACTICE HISTORY

window.showMathHistory = function() {

    const container = document.getElementById("mathPracticeContainer");

    const history = JSON.parse(
        localStorage.getItem("worldwiseMathHistory") || "[]"
    );

    if (history.length === 0) {

        container.innerHTML = `
            <div class="feature-card">
                <h2>📊 PRACTICE HISTORY</h2>
                <p>No practice results saved yet.</p>
                <button onclick="closeMathPractice()">Back</button>
            </div>
        `;

        return;
    }

    let historyHTML = "";

    for (let i = history.length - 1; i >= 0; i--) {

        const item = history[i];

        historyHTML += `
            <div class="feature-card">
                <h3>${item.classLevel} Mathematics</h3>
                <p>Score: ${item.score} / ${item.total}</p>
                <p>Percentage: ${item.percentage}%</p>
                <p>Date: ${item.date}</p>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="feature-card">
            <h2>📊 MATHEMATICS PRACTICE HISTORY</h2>

            ${historyHTML}

            <button onclick="clearMathHistory()">
                🗑️ Clear History
            </button>

            <button onclick="closeMathPractice()">
                ← Back to Mathematics
            </button>
        </div>
    `;
};
// CLEAR MATHEMATICS PRACTICE HISTORY

window.clearMathHistory = function() {

    const confirmClear = confirm(
        "Are you sure you want to clear all practice history?"
    );

    if (!confirmClear) {
        return;
    }

    localStorage.removeItem("worldwiseMathHistory");

    alert("Practice history cleared successfully!");

    window.showMathHistory();

};
// WORLDWISE MATHEMATICS LEADERBOARD

window.openMathLeaderboard = async function(classLevel = 
window.selectedMathLevel) {

    document.getElementById("selectedMathContent").style.display = "none";
    document.getElementById("mathLeaderboard").style.display = "block";

    const container = document.getElementById("mathLeaderboardContainer");

    container.innerHTML = "<p>Loading leaderboard...</p>";

    const { data, error } = await db
        .from("math_leaderboard")
        .select("*")
  .eq("class_level", classLevel);

    if (error) {
        container.innerHTML = "<p>Unable to load leaderboard.</p>";
        console.error(error);
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No scores yet. Be the first!</p>";
        return;
    }
  window.loadMathLeaderboard = window.openMathLeaderboard;

   // KEEP ONLY EACH STUDENT'S BEST SCORE

const bestScores = new Map();

for (let i = 0; i < data.length; i++) {

    const student = data[i];
    const key = student.user_id + "_" + student.class_level;

    const previous = bestScores.get(key);

    if (
        !previous ||
        Number(student.percentage) > Number(previous.percentage) ||
        (
            Number(student.percentage) === Number(previous.percentage) &&
            student.score > previous.score
        )
    ) {
        bestScores.set(key, student);
    }
}

const rankedStudents = Array.from(bestScores.values());

rankedStudents.sort(function(a, b) {
    return Number(b.percentage) - Number(a.percentage);
});

let leaderboardHTML = "";

for (let i = 0; i < rankedStudents.length; i++) {

    const student = rankedStudents[i];

    const nameParts = (student.student_name || "Student").trim().split(/\s+/);

    const displayName = nameParts.length > 1
        ? nameParts[0] + " " + nameParts[nameParts.length - 1].charAt(0) + "."
        : nameParts[0];

    leaderboardHTML += `
        <div class="feature-card">
            <h3>
    ${
        i === 0 ? "🥇" :
        i === 1 ? "🥈" :
        i === 2 ? "🥉" : "🏅"
    }
    ${i + 1}. ${displayName}
</h3>
            <p>Class: ${student.class_level}</p>
            <p>Score: ${student.score}/${student.total_questions}</p>
            <p>Percentage: ${student.percentage}%</p>
        </div>
    `;
}

container.innerHTML = leaderboardHTML;

    window.scrollTo({ top: 0, behavior: "smooth" });

};


// CLOSE MATHEMATICS LEADERBOARD

window.closeMathLeaderboard = function() {

    document.getElementById("mathLeaderboard").style.display = "none";
    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE MATHEMATICS PERFORMANCE DASHBOARD

window.openMathPerformanceDashboard = async function() {

    document.getElementById("selectedMathContent").style.display = "none";
    document.getElementById("mathPerformanceDashboard").style.display = "block";

    const container = document.getElementById("mathPerformanceContainer");

    container.innerHTML = "<p>Loading performance...</p>";

    const { data: userData } = await db.auth.getUser();

    if (!userData.user) {
        container.innerHTML = "<p>Please log in first.</p>";
        return;
    }

    const { data, error } = await db
        .from("math_leaderboard")
        .select("*")
        .eq("user_id", userData.user.id);

    if (error) {
        container.innerHTML = "<p>Unable to load performance.</p>";
        console.error(error);
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>You have no Mathematics results yet.</p>";
        return;
    }

    let bestScore = 0;
    let totalPercentage = 0;
    let gold = 0;
    let silver = 0;
    let bronze = 0;

    for (let i = 0; i < data.length; i++) {

        const item = data[i];

        if (Number(item.percentage) > bestScore) {
            bestScore = Number(item.percentage);
        }

        totalPercentage += Number(item.percentage);

        if (Number(item.percentage) >= 80) {
            gold++;
        } else if (Number(item.percentage) >= 60) {
            silver++;
        } else {
            bronze++;
        }
    }

    const average = Math.round(totalPercentage / data.length);

    container.innerHTML = `
        <div class="feature-card">
            <h3>📚 Total Practice Attempts</h3>
            <h2>${data.length}</h2>
        </div>

        <div class="feature-card">
            <h3>🏆 Best Percentage</h3>
            <h2>${bestScore}%</h2>
        </div>

        <div class="feature-card">
            <h3>📈 Average Percentage</h3>
            <h2>${average}%</h2>
        </div>

        <div class="feature-card">
            <h3>🥇 Gold Badges</h3>
            <h2>${gold}</h2>
        </div>

        <div class="feature-card">
            <h3>🥈 Silver Badges</h3>
            <h2>${silver}</h2>
        </div>

        <div class="feature-card">
            <h3>🥉 Bronze Badges</h3>
            <h2>${bronze}</h2>
        </div>
    `;

    window.scrollTo({ top: 0, behavior: "smooth" });

};


// CLOSE PERFORMANCE DASHBOARD

window.closeMathPerformanceDashboard = function() {

    document.getElementById("mathPerformanceDashboard").style.display = "none";
    document.getElementById("selectedMathContent").style.display = "block";

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE MATHEMATICS CERTIFICATE

window.openMathCertificate = async function() {

    const { data } = await db.auth.getUser();

    const studentName = data.user
        ? data.user.user_metadata.full_name || "Student"
        : "Student";

    const certificatePercentage = Math.round(
        (mathPracticeScore /
        mathPracticeQuestions[window.selectedMathLevel].length) * 100
    );

    document.getElementById("selectedMathContent").style.display = "none";
    document.getElementById("mathematicsPractice").style.display = "none";
    document.getElementById("mathCertificate").style.display = "block";

    document.getElementById("certificateStudentName").textContent =
        studentName;

    document.getElementById("certificateClass").textContent =
        window.selectedMathLevel + " MATHEMATICS";

    document.getElementById("certificateScore").textContent =
        "Score: " + certificatePercentage + "%";

    document.getElementById("certificateAwardTitle").textContent =
        certificatePercentage >= 90
        ? "🏆 CERTIFICATE OF EXCELLENCE"
        : "CERTIFICATE OF ACHIEVEMENT";

};

// CLOSE CERTIFICATE

window.closeMathCertificate = function() {

    document.getElementById("mathCertificate").style.display = "none";
    document.getElementById("mathematicsPractice").style.display = "block";

};
// WORLDWISE DEPARTMENT SYSTEM

/** @param {"Science"|"Arts"|"Commercial"} department */
window.selectDepartment = function(department) {

    window.currentDepartment = department;

    document.getElementById("educationCentre").style.display = "none";

    document.getElementById("departmentSubjects").style.display = "block";

    document.getElementById("departmentTitle").textContent =
        department.toUpperCase() + " DEPARTMENT";

    const subjects = {

        Science: [
            "Mathematics",
            "English Language",
            "Biology",
            "Chemistry",
            "Physics",
            "Further Mathematics",
            "Agricultural Science",
            "Computer Studies",
            "Geography",
            "Health Education",
            "Physical Education",
            "Technical Drawing",
            "Basic Technology"
        ],

        Arts: [
            "Mathematics",
            "English Language",
            "Literature in English",
            "Government",
            "History",
            "Christian Religious Studies",
            "Islamic Religious Studies",
            "Civic Education",
            "French",
            "Yoruba",
            "Economics",
            "Visual Arts",
            "Music"
        ],

        Commercial: [
            "Mathematics",
            "English Language",
            "Economics",
            "Commerce",
            "Financial Accounting",
            "Bookkeeping",
            "Business Studies",
            "Marketing",
            "Office Practice",
            "Insurance",
            "Computer Studies",
            "Civic Education",
            "Data Processing"
        ]

    };

    const container = document.getElementById("departmentSubjectsContainer");

    container.innerHTML = "";

    subjects[department].forEach((subject) => {

        container.innerHTML += `
            <div class="feature-card">
                <h3>📘 ${subject}</h3>
                <button onclick="openDepartmentSubject('${subject}')">
                    Open Subject →
                </button>
            </div>
        `;

    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// BACK TO DEPARTMENTS

window.backToDepartments = function() {

    document.getElementById("departmentSubjects").style.display = "none";

    document.getElementById("educationCentre").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};
// OPEN SELECTED WORLDWISE SUBJECT

/** @param {string} subject */
window.openDepartmentSubject = (subject) => {

    if (subject === "Mathematics") {
        openMathematics();
        return;
    }

    if (subject === "Biology") {
        openBiology();
        return;
    }

    window.currentGeneralSubject = subject;

    document.getElementById("departmentSubjects").style.display = "none";

    document.getElementById("generalClassSelection").style.display = "block";

    document.getElementById("generalSubjectTitle").textContent =
        subject.toUpperCase() + " — SELECT YOUR CLASS";

};
// OPEN SELECTED SUBJECT CLASS
/** @param {string} classLevel */
window.openGeneralSubjectClass = (classLevel) => {

    window.currentGeneralClass = classLevel;

    document.getElementById("generalClassSelection").style.display = "none";

    document.getElementById("generalSubjectLearning").style.display = "block";

    document.getElementById("generalLearningTitle").textContent =
        window.currentGeneralSubject.toUpperCase() + " LEARNING CENTRE";

    document.getElementById("generalLearningClass").textContent =
        window.currentGeneralClass;

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE GENERAL SUBJECT FEATURES

/** @param {string} type */
window.openGeneralContent = (type) => {
    document.getElementById("generalSubjectLearning").style.display = "none";

    document.getElementById("generalSubjectContent").style.display = "block";

    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    const titles = {
        notes: "📖 STUDY NOTES",
        lessons: "🎥 VIDEO LESSONS",
        practice: "✍️ PRACTICE QUESTIONS",
        quiz: "🏆 SUBJECT QUIZ",
        performance: "📊 PERFORMANCE DASHBOARD",
        leaderboard: "🥇 LEADERBOARD"
    };

    document.getElementById("generalContentTitle").textContent =
        subject.toUpperCase() + " — " + titles[type];

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h3>${subject}</h3>
            <p>Class: ${level}</p>
            <p>${titles[type]}</p>
            <p>Educational materials for this section will be added here.</p>
        </div>
    `;

    window.scrollTo({ top: 0, behavior: "smooth" });

};

window.openGeneralNotes = () => openGeneralContent("notes");
// LOAD WORLDWISE VIDEO LESSONS
window.openGeneralLessons = async () => {
    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        subject.toUpperCase() + " — VIDEO LESSONS";

    document.getElementById("generalContentContainer").innerHTML =
        "<h3>Loading video lessons...</h3>";

    const { data, error } = await db
        .from("worldwise_video_lessons")
        .select("*")
        .eq("subject", subject)
        .eq("class_level", level)
        .eq("is_active", true)
        .order("id", { ascending: true });

    if (error) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>Unable to load video lessons.</p>";
        console.error(error.message);
        return;
    }

    if (!data || data.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<h3>No video lessons available yet.</h3>";
        return;
    }

    document.getElementById("generalContentContainer").innerHTML =
        data.map((/** @type {any} */ item) => `
            <div class="feature-card">
                <h3>${item.lesson_title}</h3>
                <p>${item.description || ""}</p>
                <iframe
                    width="100%"
                    height="250"
                    src="${item.video_url}"
                    title="${item.lesson_title}"
                    allowfullscreen>
                </iframe>
            </div>
        `).join("");
};
// WORLDWISE PRACTICE SYSTEM
window.worldwisePracticeQuestions = [];
window.worldwisePracticeIndex = 0;
window.worldwisePracticeScore = 0;
window.worldwiseSelectedAnswer = "";

window.openGeneralPractice = async () => {
    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;
    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        subject.toUpperCase() + " — " + level + " PRACTICE";

    document.getElementById("generalContentContainer").innerHTML =
        "<h3>Loading practice questions...</h3>";

    const { data, error } = await db
        .from("quiz_questions")
        .select("*")
        .eq("subject", subject)
        .eq("class_level", level)
        .eq("is_active", true)
        .order("id", { ascending: true });
  console.log("Mathematics questions returned:", data);
console.log("Database error:", error);

    if (error) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>Unable to load questions. Please try again later.</p>";
        console.error(error.message);
        return;
    }

    if (!data || data.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>No practice questions are available for this subject and class yet.</p>";
        return;
    }

    window.worldwisePracticeQuestions = data;
    window.worldwisePracticeIndex = 0;
    window.worldwisePracticeScore = 0;

    window.showGeneralPracticeQuestion();
  // DISPLAY WORLDWISE PRACTICE QUESTION
window.showGeneralPracticeQuestion = () => {
    const questions = window.worldwisePracticeQuestions;
    const index = window.worldwisePracticeIndex;

    if (index >= questions.length) {
        window.finishGeneralPractice();
        return;
    }

    const question = questions[index];

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h3>Question ${index + 1} of ${questions.length}</h3>
            <p>⭐ Current Score: ${window.worldwisePracticeScore}</p>

<div style="background:#ddd; height:10px; border-radius:10px;">
    <div style="
        background:#04cf00;
        width:${((index + 1) / questions.length) * 100}%;
        height:10px;
        border-radius:10px;">
    </div>
</div>

            <h3>${question.question}</h3>

            <div class="practice-options">
                <button onclick="checkGeneralPracticeAnswer('A')">
                    A. ${question.option_a}
                </button>

                <button onclick="checkGeneralPracticeAnswer('B')">
                    B. ${question.option_b}
                </button>

                <button onclick="checkGeneralPracticeAnswer('C')">
                    C. ${question.option_c}
                </button>

                <button onclick="checkGeneralPracticeAnswer('D')">
                    D. ${question.option_d}
                </button>
            </div>

            <p id="generalPracticeFeedback"></p>
        </div>
    `;
};
  // CHECK WORLDWISE PRACTICE ANSWER
/** @param {"A"|"B"|"C"|"D"} answer */
window.checkGeneralPracticeAnswer = (answer) => {
    const questions = window.worldwisePracticeQuestions;
    const question = questions[window.worldwisePracticeIndex];

    const correctAnswer = question.correct_answer.toString()
        .trim().toUpperCase();

    const feedback = document.getElementById("generalPracticeFeedback");

    const buttons = document.querySelectorAll(
        "#generalContentContainer .practice-options button"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    if (answer === correctAnswer) {
        window.worldwisePracticeScore++;

        feedback.innerHTML = `
            <h3 style="color:green;">🎉 Correct! Well done!</h3>
        `;
    } else {
        feedback.innerHTML = `
            <h3 style="color:red;">❌ Incorrect!</h3>
            <p>Correct answer: ${correctAnswer}</p>
        `;
    }

    feedback.innerHTML += `
        <button onclick="nextGeneralPracticeQuestion()">
            Next Question →
        </button>
    `;
};
  // NEXT WORLDWISE PRACTICE QUESTION
window.nextGeneralPracticeQuestion = () => {
    window.worldwisePracticeIndex++;

    window.showGeneralPracticeQuestion();
};


// FINISH WORLDWISE PRACTICE
window.finishGeneralPractice = () => {
    const score = window.worldwisePracticeScore;
    const total = window.worldwisePracticeQuestions.length;

    const percentage = Math.round((score / total) * 100);
  // SAVE WORLDWISE PRACTICE HISTORY
const history = JSON.parse(
    localStorage.getItem("worldwisePracticeHistory") || "[]"
);

history.push({
    subject: window.currentGeneralSubject,
    class_level: window.currentGeneralClass,
    score: score,
    total_questions: total,
    percentage: percentage,
    date: new Date().toLocaleDateString()
});

localStorage.setItem(
    "worldwisePracticeHistory",
    JSON.stringify(history)
);

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h2>🏆 PRACTICE COMPLETED!</h2>

            <h3>Your Score: ${score}/${total}</h3>

            <h3>Percentage: ${percentage}%</h3>

            <p>
                ${percentage >= 80
                    ? "🌟 Excellent performance!"
                    : percentage >= 50
                    ? "👏 Good effort! Keep practising."
                    : "📚 Keep learning. You can improve!"}
            </p>

            <button onclick="openGeneralPractice()">
    Practise Again
</button>

<button onclick="openGeneralPracticeHistory()">
    📊 View Practice History
</button>
    `;
};
};
// WORLDWISE SUBJECT QUIZ SYSTEM
window.worldwiseQuizQuestions = [];
window.worldwiseQuizIndex = 0;
window.worldwiseQuizScore = 0;

window.openGeneralQuiz = async () => {
    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        subject.toUpperCase() + " — " + level + " QUIZ";

    document.getElementById("generalContentContainer").innerHTML =
        "<h3>Loading quiz questions...</h3>";

    let query = db
    .from("quiz_questions")
    .select("*")
    .eq("subject", subject)
    .eq("is_active", true);

if (subject === "Mathematics") {
    query = query.or(
        `class_level.eq.${level},class_level.eq.YES`
    );
} else {
    query = query.eq("class_level", level);
}

const { data, error } = await query
    .order("id", { ascending: true });

    if (error) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>Unable to load quiz questions.</p>";
        console.error(error.message);
        return;
    }

    if (!data || data.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>No quiz questions are available yet.</p>";
        return;
    }

    window.worldwiseQuizQuestions = data;
    window.worldwiseQuizIndex = 0;
    window.worldwiseQuizScore = 0;

    window.showGeneralQuizQuestion();
};
// DISPLAY WORLDWISE QUIZ QUESTION
window.showGeneralQuizQuestion = () => {
    const questions = window.worldwiseQuizQuestions;
    const index = window.worldwiseQuizIndex;

    if (index >= questions.length) {
        window.finishGeneralQuiz();
        return;
    }

    const question = questions[index];

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h3>Question ${index + 1} of ${questions.length}</h3>

            <p>⭐ Score: ${window.worldwiseQuizScore}</p>

            <h3>${question.question}</h3>

            <div class="practice-options">
                <button onclick="checkGeneralQuizAnswer('A')">
                    A. ${question.option_a}
                </button>

                <button onclick="checkGeneralQuizAnswer('B')">
                    B. ${question.option_b}
                </button>

                <button onclick="checkGeneralQuizAnswer('C')">
                    C. ${question.option_c}
                </button>

                <button onclick="checkGeneralQuizAnswer('D')">
                    D. ${question.option_d}
                </button>
            </div>

            <p id="generalQuizFeedback"></p>
        </div>
    `;
};
// CHECK WORLDWISE QUIZ ANSWER
/** @param {"A"|"B"|"C"|"D"} answer */
window.checkGeneralQuizAnswer = (answer) => {
    const questions = window.worldwiseQuizQuestions;
    const question = questions[window.worldwiseQuizIndex];

    const correctAnswer = question.correct_answer
        .toString()
        .trim()
        .toUpperCase();

    const feedback = document.getElementById("generalQuizFeedback");

    const buttons = document.querySelectorAll(
        "#generalContentContainer .practice-options button"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    if (answer === correctAnswer) {
        window.worldwiseQuizScore++;

        feedback.innerHTML =
            '<h3 style="color:green;">🎉 Correct! Well done!</h3>';
    } else {
        feedback.innerHTML = `
            <h3 style="color:red;">❌ Incorrect!</h3>
            <p>Correct answer: ${correctAnswer}</p>
        `;
    }

    feedback.innerHTML += `
        <button onclick="nextGeneralQuizQuestion()">
            Next Question →
        </button>
    `;
};
// NEXT WORLDWISE QUIZ QUESTION
window.nextGeneralQuizQuestion = () => {
    window.worldwiseQuizIndex++;
    window.showGeneralQuizQuestion();
};
// FINISH WORLDWISE QUIZ
window.finishGeneralQuiz = async () => {
    const score = window.worldwiseQuizScore;
    const total = window.worldwiseQuizQuestions.length;
    const percentage = Math.round((score / total) * 100);
  // SAVE QUIZ SCORE TO WORLDWISE LEADERBOARD
const { data: userData } = await db.auth.getUser();

if (userData.user) {
    const studentName =
        userData.user.user_metadata.full_name || "Student";

    const { error } = await db
        .from("worldwise_leaderboard")
        .insert({
            user_id: userData.user.id,
            student_name: studentName,
            subject: window.currentGeneralSubject,
            class_level: window.currentGeneralClass,
            score: score,
            total_questions: total,
            percentage: percentage
        });

    if (error) {
        console.error("Leaderboard error:", error.message);
    }
}
  // SAVE QUIZ HISTORY
const history = JSON.parse(
    localStorage.getItem("worldwiseQuizHistory") || "[]"
);

history.push({
    subject: window.currentGeneralSubject,
    class_level: window.currentGeneralClass,
    score: score,
    total_questions: total,
    percentage: percentage,
    date: new Date().toLocaleDateString()
});

localStorage.setItem(
    "worldwiseQuizHistory",
    JSON.stringify(history)
);

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h2>🏆 QUIZ COMPLETED!</h2>

            <h3>Your Score: ${score}/${total}</h3>
            <h3>Percentage: ${percentage}%</h3>

            <p>
                ${percentage >= 80
                    ? "🌟 Excellent performance!"
                    : percentage >= 50
                    ? "👏 Good effort! Keep learning."
                    : "📚 Keep studying. You can improve!"}
            </p>

            <button onclick="openGeneralQuiz()">
                🔄 Try Again
            </button>

            <button onclick="closeGeneralContent()">
                ← Back to Learning Centre
            </button>
        </div>
    `;
};
window.openGeneralPerformance = () => openGeneralContent("performance");
window.openGeneralLeaderboard = () => openGeneralContent("leaderboard");
// WORLDWISE PRACTICE HISTORY
window.openGeneralPracticeHistory = () => {
    const history = JSON.parse(
        localStorage.getItem("worldwisePracticeHistory") || "[]"
    );

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "📊 PRACTICE HISTORY";
  
    if (history.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<h3>No practice history available yet.</h3>";
        return;
    }

    document.getElementById("generalContentContainer").innerHTML =
        history.slice().reverse().map(/** @param {any} item */ (item) => `
            <div class="feature-card">
                <h3>${item.subject}</h3>
                <p>Class: ${item.class_level}</p>
                <p>Score: ${item.score}/${item.total_questions}</p>
                <p>Percentage: ${item.percentage}%</p>
                <p>Date: ${item.date}</p>
            </div>
        `).join("");
  document.getElementById("generalContentContainer").innerHTML +=
    clearHistoryButton;
  document.getElementById("generalContentContainer").innerHTML += `
    <button onclick="closeGeneralContent()">
        ← Back to Learning Centre
    </button>
`;
      window.showSubjectProgress();
};


// CLOSE GENERAL SUBJECT CONTENT

window.closeGeneralContent = () => {

    document.getElementById("generalSubjectContent").style.display = "none";

    document.getElementById("generalSubjectLearning").style.display = "block";

};
// WORLDWISE ENGLISH LANGUAGE NOTES

window.showChemistryNotes = () => {

    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    if (subject !== "English Language") {
        openGeneralContent("notes");
        return;
    }

    const englishNotes = {

        SS1: `
            <h3>1. Parts of Speech</h3>
            <p>Parts of speech are categories of words according to their functions in sentences.</p>
            <ul>
                <li>Noun – names a person, place or thing.</li>
                <li>Pronoun – replaces a noun.</li>
                <li>Verb – expresses an action or state.</li>
                <li>Adjective – describes a noun.</li>
                <li>Adverb – modifies a verb, adjective or another adverb.</li>
                <li>Preposition – shows relationships between words.</li>
                <li>Conjunction – joins words or sentences.</li>
                <li>Interjection – expresses sudden feelings.</li>
            </ul>

            <h3>2. Types of Nouns</h3>
            <p>Common nouns name general things, while proper nouns name specific people or places.</p>
            <p>Examples: boy, school, Lagos, Abdul.</p>

            <h3>3. Tenses</h3>
            <p>Tenses show the time of an action.</p>
            <ul>
                <li>Present: I eat rice.</li>
                <li>Past: I ate rice.</li>
                <li>Future: I will eat rice.</li>
            </ul>
        `,

        SS2: `
            <h3>1. Clauses and Phrases</h3>
            <p>A phrase is a group of words without a subject-verb combination that expresses a complete thought.</p>
            <p>A clause contains a subject and a verb.</p>

            <h3>2. Active and Passive Voice</h3>
            <p>Active voice: The boy kicked the ball.</p>
            <p>Passive voice: The ball was kicked by the boy.</p>

            <h3>3. Concord</h3>
            <p>Concord is the agreement between grammatical elements in a sentence.</p>
            <p>Example: She goes to school every day.</p>
        `,

        SS3: `
            <h3>1. Complex Sentences</h3>
            <p>A complex sentence contains one independent clause and at least one dependent clause.</p>
            <p>Example: I stayed indoors because it was raining.</p>

            <h3>2. Direct and Indirect Speech</h3>
            <p>Direct speech reports someone's exact words.</p>
            <p>Indirect speech reports what someone said without using their exact words.</p>

            <h3>3. Summary Writing</h3>
            <p>Summary writing involves presenting the main ideas of a passage briefly and clearly.</p>
            <ul>
                <li>Identify the main points.</li>
                <li>Avoid unnecessary details.</li>
                <li>Use your own words.</li>
                <li>Write clearly and concisely.</li>
            </ul>
        `

    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "📖 ENGLISH LANGUAGE — " + level + " NOTES";

    document.getElementById("generalContentContainer").innerHTML =
        englishNotes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE CHEMISTRY NOTES

window.showEnglishNotes = () => {

    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    const notes = {

        SS1: `
            <h3>1. Introduction to Chemistry</h3>
            <p>Chemistry is the branch of science that studies the composition, properties and changes of matter.</p>

            <h3>2. Matter</h3>
            <p>Matter is anything that has mass and occupies space.</p>
            <p>Three common states of matter are solid, liquid and gas.</p>

            <h3>3. Elements and Compounds</h3>
            <p>An element contains only one type of atom. Examples include oxygen and iron.</p>
            <p>A compound contains two or more elements chemically combined. Example: water (H₂O).</p>
        `,

        SS2: `
            <h3>1. Atomic Structure</h3>
            <p>An atom contains protons, neutrons and electrons.</p>
            <ul>
                <li>Protons have positive charges.</li>
                <li>Neutrons have no electrical charge.</li>
                <li>Electrons have negative charges.</li>
            </ul>

            <h3>2. Chemical Bonding</h3>
            <p>Chemical bonding is the force that holds atoms or ions together.</p>
            <p>Major types include ionic and covalent bonding.</p>

            <h3>3. Acids and Bases</h3>
            <p>Acids produce hydrogen ions in aqueous solution.</p>
            <p>Bases accept hydrogen ions or produce hydroxide ions in water.</p>
        `,

        SS3: `
            <h3>1. Organic Chemistry</h3>
            <p>Organic chemistry is the study of carbon compounds, especially hydrocarbons and their derivatives.</p>

            <h3>2. Hydrocarbons</h3>
            <p>Hydrocarbons contain carbon and hydrogen only.</p>
            <ul>
                <li>Alkanes have single carbon-carbon bonds.</li>
                <li>Alkenes contain at least one carbon-carbon double bond.</li>
                <li>Alkynes contain at least one carbon-carbon triple bond.</li>
            </ul>

            <h3>3. Electrolysis</h3>
            <p>Electrolysis is the chemical decomposition of an electrolyte by passing an electric current through it.</p>

            <h3>4. Chemical Equilibrium</h3>
            <p>Chemical equilibrium occurs when the forward and reverse reaction rates are equal.</p>
        `

    };

    if (subject === "English Language") {
    showEnglishNotes();
    return;
}

if (subject !== "Chemistry") {
    openGeneralContent("notes");
    return;
}
    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "⚗️ CHEMISTRY — " + level + " NOTES";

    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });

};
// WORLDWISE PHYSICS NOTES
window.showPhysicsNotes = () => {
    const level = window.currentGeneralClass;

    const physicsNotes = {
        SS1: `
            <h3>Introduction to Physics</h3>
            <p>Physics is the study of matter, energy and their interactions.</p>
            <h3>Measurement</h3>
            <p>Measurement is the process of comparing a quantity with a standard unit.</p>
            <h3>Motion</h3>
            <p>Motion is a change in the position of an object with time.</p>
        `,
        SS2: `
            <h3>Heat Energy</h3>
            <p>Heat is energy transferred from a hotter body to a colder body.</p>
            <h3>Waves</h3>
            <p>A wave is a disturbance that transfers energy from one point to another.</p>
            <h3>Electricity</h3>
            <p>Electric current is the rate of flow of electric charge.</p>
        `,
        SS3: `
            <h3>Electromagnetism</h3>
            <p>Electromagnetism studies the relationship between electricity and magnetism.</p>
            <h3>Electromagnetic Induction</h3>
            <p>Electromagnetic induction is the production of an electromotive force by a changing magnetic field.</p>
            <h3>Modern Physics</h3>
            <p>Modern physics explores topics such as atomic structure and nuclear physics.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "⚡ PHYSICS — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        physicsNotes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE FURTHER MATHEMATICS NOTES
window.showFurtherMathNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Sets</h3>
            <p>A set is a well-defined collection of objects.</p>
            <h3>Functions</h3>
            <p>A function is a relationship that assigns each input exactly one output.</p>
            <h3>Quadratic Equations</h3>
            <p>A quadratic equation has the general form ax² + bx + c = 0, where a is not zero.</p>
        `,
        SS2: `
            <h3>Trigonometry</h3>
            <p>Trigonometry studies relationships between angles and sides of triangles.</p>
            <h3>Matrices</h3>
            <p>A matrix is a rectangular arrangement of numbers in rows and columns.</p>
            <h3>Sequences and Series</h3>
            <p>A sequence is an ordered list of numbers. A series is the sum of its terms.</p>
        `,
        SS3: `
            <h3>Differentiation</h3>
            <p>Differentiation measures the rate at which a function changes.</p>
            <h3>Integration</h3>
            <p>Integration is used to find antiderivatives and calculate areas under curves.</p>
            <h3>Vectors</h3>
            <p>A vector is a quantity that has both magnitude and direction.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📐 FURTHER MATHEMATICS — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE AGRICULTURAL SCIENCE NOTES
window.showAgricultureNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Agriculture</h3>
            <p>Agriculture is the cultivation of crops and rearing of animals for human use.</p>
            <h3>Importance of Agriculture</h3>
            <ul>
                <li>Provides food.</li>
                <li>Provides employment.</li>
                <li>Supplies raw materials to industries.</li>
                <li>Provides income.</li>
            </ul>
            <h3>Branches of Agriculture</h3>
            <p>Crop production, animal production, soil science and agricultural economics.</p>
        `,
        SS2: `
            <h3>Soil Science</h3>
            <p>Soil is the upper layer of the earth where many plants grow.</p>
            <h3>Soil Types</h3>
            <p>The main soil types are sandy, clayey and loamy soil.</p>
            <h3>Farm Tools</h3>
            <p>Examples include hoes, cutlasses, spades and watering cans.</p>
        `,
        SS3: `
            <h3>Farm Management</h3>
            <p>Farm management involves planning and organising farm resources.</p>
            <h3>Animal Production</h3>
            <p>Animal production involves rearing animals for food and other useful products.</p>
            <h3>Agricultural Marketing</h3>
            <p>Agricultural marketing involves moving farm products from producers to consumers.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🌾 AGRICULTURAL SCIENCE — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE COMPUTER STUDIES NOTES
window.showComputerNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Computers</h3>
            <p>A computer is an electronic device that accepts data, processes it and produces information.</p>
            <h3>Parts of a Computer</h3>
            <ul>
                <li>Monitor</li>
                <li>Keyboard</li>
                <li>Mouse</li>
                <li>System unit</li>
            </ul>
            <h3>Types of Computers</h3>
            <p>Examples include desktop computers, laptops, tablets and smartphones.</p>
        `,
        SS2: `
            <h3>Computer Hardware</h3>
            <p>Hardware refers to the physical parts of a computer.</p>
            <h3>Computer Software</h3>
            <p>Software is a set of programs that tells a computer what to do.</p>
            <h3>Computer Networks</h3>
            <p>A computer network connects devices so they can share information and resources.</p>
        `,
        SS3: `
            <h3>Database Management</h3>
            <p>A database is an organised collection of related information.</p>
            <h3>Programming</h3>
            <p>Programming is the process of writing instructions that a computer can execute.</p>
            <h3>Internet and Cybersecurity</h3>
            <p>The internet connects computers worldwide. Cybersecurity protects systems and information from digital threats.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "💻 COMPUTER STUDIES — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE GEOGRAPHY NOTES
window.showGeographyNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Geography</h3>
            <p>Geography is the study of the earth, its features, people and environment.</p>
            <h3>Branches of Geography</h3>
            <ul>
                <li>Physical Geography</li>
                <li>Human Geography</li>
                <li>Environmental Geography</li>
            </ul>
            <h3>The Earth</h3>
            <p>The earth is the planet on which humans, animals and plants live.</p>
        `,
        SS2: `
            <h3>Weather and Climate</h3>
            <p>Weather describes atmospheric conditions over a short period, while climate describes long-term weather patterns.</p>
            <h3>Rocks</h3>
            <p>The three major rock types are igneous, sedimentary and metamorphic.</p>
            <h3>Population</h3>
            <p>Population refers to the number of people living in a particular area.</p>
        `,
        SS3: `
            <h3>Environmental Resources</h3>
            <p>Natural resources include water, soil, forests and minerals.</p>
            <h3>Environmental Pollution</h3>
            <p>Pollution is the introduction of harmful substances into the environment.</p>
            <h3>Map Reading</h3>
            <p>Map reading involves interpreting symbols, directions, scales and other map features.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🌍 GEOGRAPHY — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE HEALTH EDUCATION NOTES
window.showHealthNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Health Education</h3>
            <p>Health education teaches people how to maintain and improve their health.</p>
            <h3>Personal Hygiene</h3>
            <p>Personal hygiene involves keeping the body clean to prevent illness.</p>
            <h3>Balanced Diet</h3>
            <p>A balanced diet contains the nutrients needed for healthy growth and development.</p>
        `,
        SS2: `
            <h3>Human Body Systems</h3>
            <p>The human body contains systems that work together to maintain life.</p>
            <h3>First Aid</h3>
            <p>First aid is the immediate care given to someone who is ill or injured before professional help arrives.</p>
            <h3>Communicable Diseases</h3>
            <p>Communicable diseases are illnesses that can spread from one person to another.</p>
        `,
        SS3: `
            <h3>Community Health</h3>
            <p>Community health focuses on protecting and improving the health of people in a community.</p>
            <h3>Drug Education</h3>
            <p>Drug education teaches the safe and responsible use of medicines and the dangers of substance misuse.</p>
            <h3>Environmental Health</h3>
            <p>Environmental health involves keeping our surroundings clean and safe.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "❤️ HEALTH EDUCATION — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE PHYSICAL EDUCATION NOTES
window.showPhysicalEducationNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Physical Education</h3>
            <p>Physical Education involves learning physical activities that develop fitness, skills and healthy living.</p>
            <h3>Physical Fitness</h3>
            <p>Physical fitness is the ability to carry out daily activities effectively.</p>
            <h3>Benefits of Exercise</h3>
            <ul>
                <li>Improves fitness.</li>
                <li>Strengthens muscles.</li>
                <li>Supports healthy living.</li>
            </ul>
        `,
        SS2: `
            <h3>Team Sports</h3>
            <p>Team sports are activities in which players work together towards a common goal.</p>
            <h3>Athletics</h3>
            <p>Athletics includes running, jumping and throwing events.</p>
            <h3>Recreation</h3>
            <p>Recreation involves activities people enjoy during their free time.</p>
        `,
        SS3: `
            <h3>Sports Administration</h3>
            <p>Sports administration involves organising and managing sporting activities.</p>
            <h3>Sportsmanship</h3>
            <p>Sportsmanship means showing fairness, respect and good behaviour during sports.</p>
            <h3>Sports Injuries</h3>
            <p>Sports injuries are injuries that occur during physical activities. Proper supervision and safety practices help reduce their risk.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🏃 PHYSICAL EDUCATION — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE TECHNICAL DRAWING NOTES
window.showTechnicalDrawingNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Technical Drawing</h3>
            <p>Technical Drawing is the use of drawings to communicate technical ideas and designs.</p>
            <h3>Drawing Instruments</h3>
            <ul>
                <li>Drawing board</li>
                <li>T-square</li>
                <li>Set squares</li>
                <li>Compass</li>
                <li>Protractor</li>
            </ul>
            <h3>Types of Lines</h3>
            <p>Common lines include visible, hidden, centre and dimension lines.</p>
        `,
        SS2: `
            <h3>Orthographic Projection</h3>
            <p>Orthographic projection represents a three-dimensional object using separate two-dimensional views.</p>
            <h3>Isometric Drawing</h3>
            <p>Isometric drawing shows three dimensions of an object in one view.</p>
            <h3>Geometrical Construction</h3>
            <p>Geometrical construction involves drawing accurate shapes using drawing instruments.</p>
        `,
        SS3: `
            <h3>Building Drawing</h3>
            <p>Building drawing communicates the design and arrangement of buildings.</p>
            <h3>Assembly Drawing</h3>
            <p>An assembly drawing shows how different parts fit together.</p>
            <h3>Dimensioning</h3>
            <p>Dimensioning gives measurements needed to understand and produce an object.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📐 TECHNICAL DRAWING — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE BASIC TECHNOLOGY NOTES
window.showBasicTechnologyNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Basic Technology</h3>
            <p>Basic Technology introduces students to tools, materials, machines and technical skills.</p>
            <h3>Workshop Safety</h3>
            <p>Workshop safety involves following rules that prevent accidents and injuries.</p>
            <h3>Materials</h3>
            <p>Common materials include wood, metals, plastics and ceramics.</p>
        `,
        SS2: `
            <h3>Simple Machines</h3>
            <p>Simple machines make work easier. Examples include levers, pulleys and inclined planes.</p>
            <h3>Energy</h3>
            <p>Energy is the ability to do work.</p>
            <h3>Building Materials</h3>
            <p>Examples include cement, timber, glass and steel.</p>
        `,
        SS3: `
            <h3>Technology and Society</h3>
            <p>Technology involves applying knowledge and skills to solve practical problems.</p>
            <h3>Maintenance</h3>
            <p>Maintenance involves keeping tools, machines and equipment in good working condition.</p>
            <h3>Technical Careers</h3>
            <p>Examples include engineering, architecture and technical design.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🛠️ BASIC TECHNOLOGY — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE LITERATURE IN ENGLISH NOTES
window.showLiteratureNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Literature</h3>
            <p>Literature is the study of written and spoken creative works.</p>
            <h3>Genres of Literature</h3>
            <ul>
                <li>Prose</li>
                <li>Poetry</li>
                <li>Drama</li>
            </ul>
            <h3>Literary Devices</h3>
            <p>Examples include simile, metaphor, personification and irony.</p>
        `,
        SS2: `
            <h3>Characterisation</h3>
            <p>Characterisation is the way a writer presents and develops characters in a literary work.</p>
            <h3>Plot</h3>
            <p>Plot is the sequence of events in a story or play.</p>
            <h3>Themes</h3>
            <p>Themes are the central ideas explored in a literary work.</p>
        `,
        SS3: `
            <h3>Literary Appreciation</h3>
            <p>Literary appreciation involves examining and understanding the meaning and artistic features of a literary work.</p>
            <h3>Figures of Speech</h3>
            <p>Figures of speech include metaphor, hyperbole, irony and symbolism.</p>
            <h3>Literary Criticism</h3>
            <p>Literary criticism involves analysing and evaluating literary works.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📚 LITERATURE IN ENGLISH — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE GOVERNMENT NOTES
window.showGovernmentNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Government</h3>
            <p>Government is the institution responsible for making and enforcing laws in a state.</p>
            <h3>Functions of Government</h3>
            <ul>
                <li>Maintaining law and order.</li>
                <li>Protecting citizens.</li>
                <li>Providing public services.</li>
                <li>Defending the country.</li>
            </ul>
            <h3>Arms of Government</h3>
            <p>The three arms are the Legislature, Executive and Judiciary.</p>
        `,
        SS2: `
            <h3>Democracy</h3>
            <p>Democracy is a system of government in which citizens choose their leaders through elections.</p>
            <h3>Constitution</h3>
            <p>A constitution is the body of fundamental laws and principles guiding a country.</p>
            <h3>Political Parties</h3>
            <p>Political parties are organised groups that seek to gain political power through elections.</p>
        `,
        SS3: `
            <h3>International Relations</h3>
            <p>International relations involve interactions between countries and international organisations.</p>
            <h3>Public Administration</h3>
            <p>Public administration is the implementation of government policies and programmes.</p>
            <h3>Electoral System</h3>
            <p>An electoral system is the method used to conduct elections and determine their results.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🏛️ GOVERNMENT — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE HISTORY NOTES
window.showHistoryNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to History</h3>
            <p>History is the study of past events and human activities.</p>
            <h3>Sources of History</h3>
            <ul>
                <li>Oral tradition</li>
                <li>Written records</li>
                <li>Archaeological evidence</li>
                <li>Historical objects</li>
            </ul>
            <h3>Importance of History</h3>
            <p>History helps us understand our past and learn from earlier generations.</p>
        `,
        SS2: `
            <h3>Pre-colonial African Societies</h3>
            <p>African societies had different political, economic and social systems before colonial rule.</p>
            <h3>Trans-Saharan Trade</h3>
            <p>Trans-Saharan trade connected West Africa with North Africa through commercial routes across the Sahara.</p>
            <h3>European Contact</h3>
            <p>European contact influenced trade, culture and political developments in parts of Africa.</p>
        `,
        SS3: `
            <h3>Colonial Rule in Nigeria</h3>
            <p>Colonial rule was the period when Britain controlled Nigeria before independence in 1960.</p>
            <h3>Nigerian Independence</h3>
            <p>Nigeria gained independence from Britain on 1 October 1960.</p>
            <h3>Historical Development</h3>
            <p>Studying modern history helps explain political and social changes in Nigeria and the world.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📜 HISTORY — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE CHRISTIAN RELIGIOUS STUDIES NOTES
window.showCRSNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Creation Story</h3>
            <p>The Bible teaches that God created the heavens, the earth and all living things.</p>
            <h3>The Fall of Man</h3>
            <p>The Fall of Man describes Adam and Eve's disobedience to God's instruction in the Garden of Eden.</p>
            <h3>Faith</h3>
            <p>Faith means trusting and believing in God.</p>
        `,
        SS2: `
            <h3>The Life of Jesus Christ</h3>
            <p>Jesus Christ taught about God's kingdom, love, forgiveness and salvation.</p>
            <h3>The Sermon on the Mount</h3>
            <p>The Sermon on the Mount contains important teachings of Jesus, including the Beatitudes.</p>
            <h3>Parables</h3>
            <p>Parables are short stories used to teach spiritual and moral lessons.</p>
        `,
        SS3: `
            <h3>The Early Church</h3>
            <p>The early Christian Church grew through the work of Jesus' disciples and apostles.</p>
            <h3>Christian Living</h3>
            <p>Christian living involves practising love, honesty, forgiveness and service to others.</p>
            <h3>Christian Unity</h3>
            <p>Christian unity encourages believers to live together in peace and cooperation.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "✝️ CHRISTIAN RELIGIOUS STUDIES — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE ISLAMIC RELIGIOUS STUDIES NOTES
window.showIRSNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Introduction to Islam</h3>
            <p>Islam is a religion based on submission to the will of Allah.</p>
            <h3>The Five Pillars of Islam</h3>
            <ol>
                <li>Shahadah</li>
                <li>Salah</li>
                <li>Zakah</li>
                <li>Sawm</li>
                <li>Hajj</li>
            </ol>
            <h3>The Qur'an</h3>
            <p>The Qur'an is the holy book of Islam, revealed to Prophet Muhammad (peace be upon him).</p>
        `,
        SS2: `
            <h3>Hadith</h3>
            <p>Hadith refers to the recorded sayings, actions and approvals of Prophet Muhammad (peace be upon him).</p>
            <h3>Prophet Muhammad's Character</h3>
            <p>He was known for honesty, patience, kindness and trustworthiness.</p>
            <h3>Islamic Morality</h3>
            <p>Islam encourages truthfulness, justice, respect and kindness to others.</p>
        `,
        SS3: `
            <h3>Islamic Law</h3>
            <p>Islamic law, known as Sharia, provides guidance for religious and everyday life.</p>
            <h3>Islamic Brotherhood</h3>
            <p>Islamic brotherhood promotes unity, cooperation and care among Muslims.</p>
            <h3>Islam and Peace</h3>
            <p>Islam teaches peace, justice, compassion and respect for others.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "☪️ ISLAMIC RELIGIOUS STUDIES — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE CIVIC EDUCATION NOTES
window.showCivicNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Civic Education</h3>
            <p>Civic Education teaches citizens about their rights, duties and responsibilities.</p>
            <h3>Rights of Citizens</h3>
            <ul>
                <li>Right to life.</li>
                <li>Right to education.</li>
                <li>Freedom of expression.</li>
                <li>Right to fair hearing.</li>
            </ul>
            <h3>Responsibilities of Citizens</h3>
            <p>Citizens should obey laws, respect others and contribute to society.</p>
        `,
        SS2: `
            <h3>Democracy</h3>
            <p>Democracy is government by the people, usually through elected representatives.</p>
            <h3>Rule of Law</h3>
            <p>Rule of law means that everyone is subject to the law.</p>
            <h3>National Values</h3>
            <p>National values include honesty, discipline, tolerance and cooperation.</p>
        `,
        SS3: `
            <h3>Human Rights</h3>
            <p>Human rights are basic freedoms and protections belonging to every person.</p>
            <h3>National Integration</h3>
            <p>National integration encourages unity among people from different backgrounds.</p>
            <h3>Peace and Conflict Resolution</h3>
            <p>Conflict resolution involves peaceful methods of settling disagreements.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🤝 CIVIC EDUCATION — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE FRENCH NOTES
window.showFrenchNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Les Salutations (Greetings)</h3>
            <ul>
                <li>Bonjour — Good morning / Hello</li>
                <li>Bonsoir — Good evening</li>
                <li>Merci — Thank you</li>
                <li>Au revoir — Goodbye</li>
            </ul>
            <h3>Se Présenter (Introducing Yourself)</h3>
            <p>Je m'appelle Malik — My name is Malik.</p>
            <p>Comment tu t'appelles ? — What is your name?</p>
            <h3>Les Nombres (Numbers)</h3>
            <p>Un (1), deux (2), trois (3), quatre (4), cinq (5).</p>
        `,
        SS2: `
            <h3>La Famille (Family)</h3>
            <ul>
                <li>Le père — Father</li>
                <li>La mère — Mother</li>
                <li>Le frère — Brother</li>
                <li>La sœur — Sister</li>
            </ul>
            <h3>Les Verbes (Verbs)</h3>
            <p>Être — To be</p>
            <p>Avoir — To have</p>
            <p>Aller — To go</p>
            <h3>Les Jours (Days)</h3>
            <p>Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.</p>
        `,
        SS3: `
            <h3>Les Temps (Tenses)</h3>
            <p>Le présent — Present tense.</p>
            <p>Le passé composé — Past tense.</p>
            <p>Le futur simple — Future tense.</p>
            <h3>La Composition</h3>
            <p>Learn to write letters, descriptions and short essays in French.</p>
            <h3>La Compréhension</h3>
            <p>Reading comprehension helps you understand written French passages.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🇫🇷 FRENCH — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE YORUBA NOTES
window.showYorubaNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Ìṣáájú Èdè Yorùbá</h3>
            <p>Èdè Yorùbá jẹ́ èdè tí àwọn ènìyàn Yorùbá ń sọ.</p>
            <h3>Àwọn Fáwẹ́lì</h3>
            <p>Àwọn fáwẹ́lì Yorùbá ni: a, e, ẹ, i, o, ọ, u.</p>
            <h3>Àwọn Ohùn Èdè</h3>
            <p>Ohùn gíga, ohùn àárín àti ohùn ìsàlẹ̀ ni àwọn ohùn pàtàkì nínú èdè Yorùbá.</p>
        `,
        SS2: `
            <h3>Òwe Yorùbá</h3>
            <p>Òwe jẹ́ ọ̀rọ̀ ọgbọ́n tí a máa ń lò láti kọ́ni ní ẹ̀kọ́.</p>
            <p>Àpẹẹrẹ: Ọ̀gbọ́n ju agbára lọ.</p>
            <h3>Àlọ́ àti Àpamọ̀</h3>
            <p>Àlọ́ jẹ́ ìtàn àròsọ tí a ń lò láti kọ́ni ní ẹ̀kọ́.</p>
            <h3>Àṣà Yorùbá</h3>
            <p>Àṣà Yorùbá ní orin, ijó, ìgbéyàwó àti ìṣe ìbílẹ̀.</p>
        `,
        SS3: `
            <h3>Lítíréṣọ̀ Yorùbá</h3>
            <p>Lítíréṣọ̀ Yorùbá ní ewì, eré-onítàn àti ìtàn àròsọ.</p>
            <h3>Ìtúpalẹ̀ Ewì</h3>
            <p>Ìtúpalẹ̀ ewì ni ṣíṣe àlàyé ìtumọ̀, èrò àti ọ̀nà tí akéwì gbà kọ ewì.</p>
            <h3>Ìkọ̀wé</h3>
            <p>Àwọn akẹ́kọ̀ọ́ gbọ́dọ̀ kọ́ bí a ṣe ń kọ lẹ́tà àti àròkọ ní èdè Yorùbá.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🇳🇬 YORUBA — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE ECONOMICS NOTES
window.showEconomicsNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Economics</h3>
            <p>Economics is the study of how people use limited resources to satisfy unlimited wants.</p>
            <h3>Basic Economic Problems</h3>
            <p>Scarcity, choice and opportunity cost are basic economic concepts.</p>
            <h3>Factors of Production</h3>
            <p>Land, labour, capital and entrepreneurship.</p>
        `,
        SS2: `
            <h3>Demand</h3>
            <p>Demand is the quantity of a commodity consumers are willing and able to buy at a given price.</p>
            <h3>Supply</h3>
            <p>Supply is the quantity of a commodity producers are willing and able to offer for sale.</p>
            <h3>Market Equilibrium</h3>
            <p>Market equilibrium occurs when demand equals supply.</p>
        `,
        SS3: `
            <h3>National Income</h3>
            <p>National income is the total income earned by a country's factors of production over a period.</p>
            <h3>Inflation</h3>
            <p>Inflation is a sustained increase in the general price level of goods and services.</p>
            <h3>International Trade</h3>
            <p>International trade is the exchange of goods and services between countries.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📊 ECONOMICS — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE VISUAL ARTS NOTES
window.showVisualArtsNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Visual Arts</h3>
            <p>Visual Arts are creative activities that produce things we can see, such as drawings, paintings and sculptures.</p>
            <h3>Elements of Art</h3>
            <p>Line, shape, colour, texture, form and space.</p>
            <h3>Types of Art</h3>
            <p>Drawing, painting, sculpture and printing.</p>
        `,
        SS2: `
            <h3>Principles of Design</h3>
            <p>Balance, rhythm, unity, emphasis, contrast and proportion.</p>
            <h3>Colour Theory</h3>
            <p>Primary colours are red, yellow and blue. Secondary colours include green, orange and violet.</p>
            <h3>Drawing Techniques</h3>
            <p>Shading, blending, hatching and cross-hatching.</p>
        `,
        SS3: `
            <h3>Art Appreciation</h3>
            <p>Art appreciation involves observing, describing and evaluating works of art.</p>
            <h3>Art History</h3>
            <p>Art history studies the development of art across different periods and cultures.</p>
            <h3>Careers in Visual Arts</h3>
            <p>Graphic design, illustration, painting, sculpture and photography.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🎨 VISUAL ARTS — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE MUSIC NOTES
window.showMusicNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Music</h3>
            <p>Music is the art of combining sounds and silence to create enjoyable compositions.</p>
            <h3>Elements of Music</h3>
            <p>Melody, rhythm, harmony, tempo and dynamics.</p>
            <h3>Musical Instruments</h3>
            <p>Examples include drums, piano, flute and guitar.</p>
        `,
        SS2: `
            <h3>Musical Notation</h3>
            <p>Musical notation is a system of writing music using symbols.</p>
            <h3>The Staff</h3>
            <p>The musical staff consists of five lines and four spaces.</p>
            <h3>Musical Scales</h3>
            <p>A scale is a series of musical notes arranged in ascending or descending order.</p>
        `,
        SS3: `
            <h3>History of Nigerian Music</h3>
            <p>Nigerian music includes traditional, religious and contemporary styles.</p>
            <h3>Music Composition</h3>
            <p>Composition is the process of creating and arranging musical ideas.</p>
            <h3>Careers in Music</h3>
            <p>Music careers include singing, teaching, composing and music production.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🎵 MUSIC — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE COMMERCE NOTES
window.showCommerceNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Commerce</h3>
            <p>Commerce involves the buying, selling and distribution of goods and services.</p>
            <h3>Branches of Commerce</h3>
            <p>Trade and aids to trade are the two major branches of commerce.</p>
            <h3>Trade</h3>
            <p>Trade is the buying and selling of goods and services.</p>
        `,
        SS2: `
            <h3>Home Trade</h3>
            <p>Home trade is the buying and selling of goods within a country.</p>
            <h3>Foreign Trade</h3>
            <p>Foreign trade involves buying and selling between different countries.</p>
            <h3>Aids to Trade</h3>
            <p>Transport, banking, insurance, advertising and warehousing help trade.</p>
        `,
        SS3: `
            <h3>Business Documents</h3>
            <p>Examples include invoices, receipts, delivery notes and statements of account.</p>
            <h3>Channels of Distribution</h3>
            <p>These are the routes through which goods move from producers to consumers.</p>
            <h3>International Trade</h3>
            <p>International trade is the exchange of goods and services across national borders.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "💼 COMMERCE — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE FINANCIAL ACCOUNTING NOTES
window.showFinancialAccountingNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Accounting</h3>
            <p>Accounting is the process of recording, classifying, summarising and interpreting financial transactions.</p>
            <h3>Users of Accounting Information</h3>
            <p>Business owners, managers, investors, creditors and government.</p>
            <h3>Source Documents</h3>
            <p>Receipts, invoices, cheques and debit notes provide evidence of transactions.</p>
        `,
        SS2: `
            <h3>Double Entry Principle</h3>
            <p>Every financial transaction has two sides: a debit entry and a credit entry.</p>
            <h3>Books of Original Entry</h3>
            <p>Examples include the sales journal, purchases journal and cash book.</p>
            <h3>Trial Balance</h3>
            <p>A trial balance is a list of ledger balances prepared to check the arithmetic accuracy of accounts.</p>
        `,
        SS3: `
            <h3>Final Accounts</h3>
            <p>Final accounts are prepared to determine the financial performance and position of a business.</p>
            <h3>Trading Account</h3>
            <p>A trading account helps determine the gross profit or gross loss of a business.</p>
            <h3>Balance Sheet</h3>
            <p>A balance sheet shows the assets, liabilities and capital of a business on a particular date.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📊 FINANCIAL ACCOUNTING — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE BOOKKEEPING NOTES
window.showBookkeepingNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Bookkeeping</h3>
            <p>Bookkeeping is the systematic recording of financial transactions of a business.</p>
            <h3>Importance of Bookkeeping</h3>
            <p>It helps businesses track income, expenses, debts and profits.</p>
            <h3>Types of Transactions</h3>
            <p>Cash transactions and credit transactions.</p>
        `,
        SS2: `
            <h3>Cash Book</h3>
            <p>A cash book records money received and money paid by a business.</p>
            <h3>Petty Cash Book</h3>
            <p>A petty cash book records small everyday business expenses.</p>
            <h3>Ledger</h3>
            <p>A ledger is the principal book containing accounts used to classify transactions.</p>
        `,
        SS3: `
            <h3>Bank Reconciliation</h3>
            <p>Bank reconciliation compares the cash book balance with the bank statement balance.</p>
            <h3>Correction of Errors</h3>
            <p>Errors in accounting records can be corrected using appropriate journal entries.</p>
            <h3>Final Accounts</h3>
            <p>Final accounts help determine the profit or loss and financial position of a business.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📚 BOOKKEEPING — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE MARKETING NOTES
window.showMarketingNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Marketing</h3>
            <p>Marketing involves identifying customer needs and satisfying them through products and services.</p>
            <h3>Functions of Marketing</h3>
            <p>Buying, selling, transportation, storage and advertising.</p>
            <h3>Types of Markets</h3>
            <p>Examples include consumer markets and industrial markets.</p>
        `,
        SS2: `
            <h3>Marketing Mix</h3>
            <p>The four Ps are Product, Price, Place and Promotion.</p>
            <h3>Market Segmentation</h3>
            <p>Market segmentation means dividing customers into groups with similar needs.</p>
            <h3>Advertising</h3>
            <p>Advertising informs and persuades customers about products and services.</p>
        `,
        SS3: `
            <h3>Consumer Behaviour</h3>
            <p>Consumer behaviour studies how people choose, buy and use goods and services.</p>
            <h3>Product Life Cycle</h3>
            <p>The stages are introduction, growth, maturity and decline.</p>
            <h3>Marketing Research</h3>
            <p>Marketing research involves collecting and analysing information about customers and markets.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📈 MARKETING — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE OFFICE PRACTICE NOTES
window.showOfficePracticeNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Office Practice</h3>
            <p>Office Practice involves the activities and procedures used to run an office effectively.</p>
            <h3>Office Workers</h3>
            <p>Examples include secretaries, receptionists, clerks and office managers.</p>
            <h3>Office Equipment</h3>
            <p>Computers, printers, photocopiers and telephones are common office equipment.</p>
        `,
        SS2: `
            <h3>Office Communication</h3>
            <p>Communication is the exchange of information between people in an organisation.</p>
            <h3>Filing Systems</h3>
            <p>Filing involves arranging and storing documents for easy retrieval.</p>
            <h3>Office Correspondence</h3>
            <p>Examples include business letters, memos and reports.</p>
        `,
        SS3: `
            <h3>Office Management</h3>
            <p>Office management involves planning, organising and controlling office activities.</p>
            <h3>Record Management</h3>
            <p>Records must be properly created, stored, protected and retrieved.</p>
            <h3>Office Ethics</h3>
            <p>Professional conduct includes honesty, punctuality, confidentiality and responsibility.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📁 OFFICE PRACTICE — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE INSURANCE NOTES
window.showInsuranceNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Insurance</h3>
            <p>Insurance is an agreement that provides financial protection against specified risks.</p>
            <h3>Importance of Insurance</h3>
            <p>It provides financial security and helps individuals and businesses manage risks.</p>
            <h3>Basic Insurance Terms</h3>
            <p>Premium, policyholder, insurer and insurance policy.</p>
        `,
        SS2: `
            <h3>Principles of Insurance</h3>
            <p>Important principles include utmost good faith, insurable interest, indemnity and contribution.</p>
            <h3>Types of Insurance</h3>
            <p>Life, motor, fire, marine and health insurance.</p>
            <h3>Insurance Premium</h3>
            <p>A premium is the amount paid to an insurance company for coverage.</p>
        `,
        SS3: `
            <h3>Insurance Documents</h3>
            <p>Examples include proposal forms, insurance policies and claim forms.</p>
            <h3>Insurance Claims</h3>
            <p>A claim is a formal request for payment under an insurance policy.</p>
            <h3>Role of Insurance in Business</h3>
            <p>Insurance helps businesses manage financial risks and maintain stability.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🛡️ INSURANCE — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE DATA PROCESSING NOTES
window.showDataProcessingNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Data Processing</h3>
            <p>Data processing is the collection and conversion of raw data into meaningful information.</p>
            <h3>Types of Data</h3>
            <p>Data can be numerical, textual, audio or visual.</p>
            <h3>Stages of Data Processing</h3>
            <p>Collection, input, processing, output and storage.</p>
        `,
        SS2: `
            <h3>Methods of Data Processing</h3>
            <p>Manual, mechanical and electronic data processing.</p>
            <h3>Computer Data Processing</h3>
            <p>Computers process data using input, processing, output and storage operations.</p>
            <h3>Data Storage</h3>
            <p>Examples include hard drives, flash drives and memory cards.</p>
        `,
        SS3: `
            <h3>Database Management</h3>
            <p>A database is an organised collection of related data.</p>
            <h3>Data Security</h3>
            <p>Data security protects information against unauthorised access, alteration and loss.</p>
            <h3>Information Systems</h3>
            <p>Information systems collect, process, store and distribute information.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "💻 DATA PROCESSING — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE BUSINESS STUDIES NOTES
window.showBusinessStudiesNotes = () => {
    const level = window.currentGeneralClass;

    const notes = {
        SS1: `
            <h3>Meaning of Business Studies</h3>
            <p>Business Studies introduces learners to business activities and how organisations operate.</p>
            <h3>Types of Business Activities</h3>
            <p>Production, distribution, buying and selling of goods and services.</p>
            <h3>Qualities of an Entrepreneur</h3>
            <p>Creativity, honesty, confidence, hard work and good decision-making.</p>
        `,
        SS2: `
            <h3>Forms of Business Organisation</h3>
            <p>Examples include sole proprietorship, partnership, private limited companies and public limited companies.</p>
            <h3>Business Communication</h3>
            <p>Business communication involves sharing information within and outside an organisation.</p>
            <h3>Sources of Business Finance</h3>
            <p>Personal savings, loans, shares and retained profits.</p>
        `,
        SS3: `
            <h3>Business Management</h3>
            <p>Business management involves planning, organising, directing and controlling business activities.</p>
            <h3>Customer Relations</h3>
            <p>Good customer relations involve courtesy, honesty, effective communication and prompt service.</p>
            <h3>Business Ethics</h3>
            <p>Business ethics are moral principles that guide business decisions and behaviour.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "📚 BUSINESS STUDIES — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        notes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// WORLDWISE NOTES CONTROLLER
window.openGeneralNotes = () => {
    const subject = window.currentGeneralSubject;

    if (subject === "English Language") {
        window.showEnglishNotes();
   } else if (subject === "Chemistry") {
    window.showChemistryNotes();
} else if (subject === "Biology") {
    window.showBiologyNotes();
} else if (subject === "Physics") {
    window.showPhysicsNotes();
} else if (subject === "Further Mathematics") {
    window.showFurtherMathNotes();
} else if (subject === "Agricultural Science") {
    window.showAgricultureNotes();
} else if (subject === "Computer Studies") {
    window.showComputerNotes();
} else if (subject === "Geography") {
    window.showGeographyNotes();
} else if (subject === "Health Education") {
    window.showHealthNotes();
} else if (subject === "Physical Education") {
    window.showPhysicalEducationNotes();
} else if (subject === "Technical Drawing") {
    window.showTechnicalDrawingNotes();
} else if (subject === "Basic Technology") {
    window.showBasicTechnologyNotes();
} else if (subject === "Literature in English") {
    window.showLiteratureNotes();
} else if (subject === "Government") {
    window.showGovernmentNotes();
} else if (subject === "History") {
    window.showHistoryNotes();
} else if (subject === "Christian Religious Studies") {
    window.showCRSNotes();
} else if (subject === "Islamic Religious Studies") {
    window.showIRSNotes();
} else if (subject === "Civic Education") {
    window.showCivicNotes();
} else if (subject === "French") {
    window.showFrenchNotes();
} else if (subject === "Yoruba") {
    window.showYorubaNotes();
} else if (subject === "Economics") {
    window.showEconomicsNotes();
} else if (subject === "Visual Arts") {
    window.showVisualArtsNotes();
} else if (subject === "Music") {
    window.showMusicNotes();
} else if (subject === "Commerce") {
    window.showCommerceNotes();
} else if (subject === "Financial Accounting") {
    window.showFinancialAccountingNotes();
} else if (subject === "Bookkeeping") {
    window.showBookkeepingNotes();
} else if (subject === "Marketing") {
    window.showMarketingNotes();
} else if (subject === "Office Practice") {
    window.showOfficePracticeNotes();
} else if (subject === "Insurance") {
    window.showInsuranceNotes();
} else if (subject === "Data Processing") {
    window.showDataProcessingNotes();
} else if (subject === "Business Studies") {
    window.showBusinessStudiesNotes();
} else {
        openGeneralContent("notes");
    }
};
// WORLDWISE BIOLOGY NOTES
window.showBiologyNotes = () => {
    const level = window.currentGeneralClass;

    const biologyNotes = {
        SS1: `
            <h3>Introduction to Biology</h3>
            <p>Biology is the scientific study of living things.</p>
            <h3>Characteristics of Living Things</h3>
            <ul>
                <li>Movement</li>
                <li>Respiration</li>
                <li>Sensitivity</li>
                <li>Growth</li>
                <li>Reproduction</li>
                <li>Excretion</li>
                <li>Nutrition</li>
            </ul>
            <h3>Cell</h3>
            <p>The cell is the basic structural and functional unit of life.</p>
        `,
        SS2: `
            <h3>Nutrition</h3>
            <p>Nutrition is the process by which organisms obtain and use food.</p>
            <h3>Transport System</h3>
            <p>Transport systems move useful substances around living organisms.</p>
            <h3>Respiration</h3>
            <p>Respiration releases energy from food in living cells.</p>
        `,
        SS3: `
            <h3>Genetics</h3>
            <p>Genetics is the study of heredity and variation.</p>
            <h3>Evolution</h3>
            <p>Evolution refers to changes in inherited characteristics of populations over generations.</p>
            <h3>Ecology</h3>
            <p>Ecology is the study of how organisms interact with one another and their environment.</p>
        `
    };

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";
    document.getElementById("generalContentTitle").textContent =
        "🌱 BIOLOGY — " + level + " NOTES";
    document.getElementById("generalContentContainer").innerHTML =
        biologyNotes[level];

    window.scrollTo({ top: 0, behavior: "smooth" });
};
// CLEAR WORLDWISE PRACTICE HISTORY
window.clearGeneralPracticeHistory = () => {
    const confirmClear = confirm(
        "Are you sure you want to clear your practice history?"
    );

    if (!confirmClear) return;

    localStorage.removeItem("worldwisePracticeHistory");
    window.openGeneralPracticeHistory();
};
// WORLDWISE QUIZ HISTORY
window.openGeneralQuizHistory = () => {
    const history = JSON.parse(
        localStorage.getItem("worldwiseQuizHistory") || "[]"
    );

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "🏆 QUIZ HISTORY";

    if (history.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<h3>No quiz history available yet.</h3>";
        return;
    }

    document.getElementById("generalContentContainer").innerHTML =
       history.slice().reverse().map(/** @param {any} item */ (item) => `
            <div class="feature-card">
                <h3>${item.subject}</h3>
                <p>Class: ${item.class_level}</p>
                <p>Score: ${item.score}/${item.total_questions}</p>
                <p>Percentage: ${item.percentage}%</p>
                <p>Date: ${item.date}</p>
            </div>
        `).join("");
};
// WORLDWISE PERFORMANCE DASHBOARD
window.openGeneralPerformance = () => {
    const practiceHistory = JSON.parse(
        localStorage.getItem("worldwisePracticeHistory") || "[]"
    );

    const quizHistory = JSON.parse(
        localStorage.getItem("worldwiseQuizHistory") || "[]"
    );

    const totalPractice = practiceHistory.length;
    const totalQuizzes = quizHistory.length;

    const allResults = [...practiceHistory, ...quizHistory];

    const averageScore = allResults.length
        ? Math.round(
            allResults.reduce((sum, item) => sum + item.percentage, 0)
            / allResults.length
        )
        : 0;

    const bestScore = allResults.length
        ? Math.max(...allResults.map(item => item.percentage))
        : 0;

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "📊 PERFORMANCE DASHBOARD";

    document.getElementById("generalContentContainer").innerHTML = `
        <div class="feature-card">
            <h3>📚 Total Practice Attempts</h3>
            <h2>${totalPractice}</h2>
        </div>

        <div class="feature-card">
            <h3>🏆 Total Quiz Attempts</h3>
            <h2>${totalQuizzes}</h2>
        </div>

        <div class="feature-card">
            <h3>📈 Average Performance</h3>
            <h2>${averageScore}%</h2>
        </div>

        <div class="feature-card">
            <h3>⭐ Best Performance</h3>
            <h2>${bestScore}%</h2>
        </div>
    `;
};
// WORLDWISE SUBJECT PROGRESS
window.showSubjectProgress = () => {
    const practiceHistory = JSON.parse(
        localStorage.getItem("worldwisePracticeHistory") || "[]"
    );

    const quizHistory = JSON.parse(
        localStorage.getItem("worldwiseQuizHistory") || "[]"
    );

    const allResults = [...practiceHistory, ...quizHistory];

    const subjectNames = [
        ...new Set(allResults.map(item => item.subject))
    ];

    let progressHTML = "";

    subjectNames.forEach((subject) => {
        const results = allResults.filter(
            item => item.subject === subject
        );

        const average = Math.round(
            results.reduce((sum, item) => sum + item.percentage, 0)
            / results.length
        );

        progressHTML += `
            <div class="feature-card">
                <h3>${subject}</h3>
                <p>Average Score: ${average}%</p>

                <div style="background:#ddd; height:12px; border-radius:10px;">
                    <div style="
                        background:#04cf00;
                        width:${average}%;
                        height:12px;
                        border-radius:10px;">
                    </div>
                </div>
            </div>
        `;
    });

    document.getElementById("generalContentContainer").innerHTML += `
        <h2>📚 SUBJECT PROGRESS</h2>
        ${progressHTML || "<p>No subject results available yet.</p>"}
    `;
};
// WORLDWISE LEADERBOARD
window.openGeneralLeaderboard = async () => {
    const subject = window.currentGeneralSubject;
    const level = window.currentGeneralClass;

    document.getElementById("generalSubjectLearning").style.display = "none";
    document.getElementById("generalSubjectContent").style.display = "block";

    document.getElementById("generalContentTitle").textContent =
        "🥇 WORLDWISE LEADERBOARD";

    document.getElementById("generalContentContainer").innerHTML =
        "<h3>Loading leaderboard...</h3>";

    const { data, error } = await db
        .from("worldwise_leaderboard")
        .select("*")
        .eq("subject", subject)
        .eq("class_level", level)
        .order("percentage", { ascending: false })
        .limit(50);

    if (error) {
        document.getElementById("generalContentContainer").innerHTML =
            "<p>Unable to load leaderboard.</p>";
        console.error(error.message);
        return;
    }

    if (!data || data.length === 0) {
        document.getElementById("generalContentContainer").innerHTML =
            "<h3>No leaderboard scores available yet.</h3>";
        return;
    }

    document.getElementById("generalContentContainer").innerHTML =
        data.map(/** @param {any} item @param {number} index */ (item, index) => `
            <div class="feature-card">
                <h3>
                    ${index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "🏅"}
                    Position ${index + 1}
                </h3>
                <p>Student: ${item.student_name}</p>
                <p>Score: ${item.score}/${item.total_questions}</p>
                <p>Percentage: ${item.percentage}%</p>
            </div>
        `).join("");
};
// WORLDWISE STUDENT PROFILE CAMERA

/** @type {MediaStream | null} */
let studentCameraStream = null;

window.startStudentCamera = async function() {

    const camera = document.getElementById("studentCamera");
    const placeholder = document.getElementById("cameraPlaceholder");
    const preview = document.getElementById("studentPhotoPreview");

    try {

        if (studentCameraStream) {
            studentCameraStream.getTracks().forEach(track => track.stop());
        }

        preview.style.display = "none";

        studentCameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false
        });

        camera.srcObject = studentCameraStream;
        await camera.play();

        camera.style.display = "block";
        placeholder.style.display = "none";

        document.getElementById("openCameraBtn").style.display = "none";
        document.getElementById("capturePhotoBtn").style.display = "block";
        document.getElementById("retakePhotoBtn").style.display = "none";

    } catch (error) {

        alert("Camera Error: " + error.name + "\n" + error.message);
        console.error(error);

    }

};

// CAPTURE STUDENT PHOTO

window.captureStudentPhoto = function() {

    const camera = document.getElementById("studentCamera");
    const canvas = document.getElementById("studentCanvas");
    const preview = document.getElementById("studentPhotoPreview");

    if (!studentCameraStream || !camera.videoWidth) {
        alert("Please open the camera first.");
        return;
    }

    const context = canvas.getContext("2d");

    canvas.width = camera.videoWidth;
    canvas.height = camera.videoHeight;

    context.drawImage(
        camera,
        0,
        0,
        canvas.width,
        canvas.height
    );

    window.studentPhotoData = canvas.toDataURL("image/jpeg", 0.85);

    preview.src = window.studentPhotoData;
    preview.style.display = "block";

    camera.style.display = "none";

    studentCameraStream.getTracks().forEach(track => track.stop());
    studentCameraStream = null;

    document.getElementById("capturePhotoBtn").style.display = "none";
    document.getElementById("retakePhotoBtn").style.display = "block";

    alert("Profile photo captured successfully!");

};
// WORLDWISE CAMERA CLEANUP

window.addEventListener("pagehide", function() {

    if (studentCameraStream) {

        studentCameraStream.getTracks().forEach(track => {
            track.stop();
        });

        studentCameraStream = null;
    }

});
// WORLDWISE PASSWORD RESET

window.resetWorldwisePassword = async function() {

    const email = document.getElementById("loginEmail").value.trim();

    if (!email) {
        alert("Please enter your email address first.");
        return;
    }

    const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin
    });

    if (error) {
        alert(error.message);
        return;
    }

    alert("Password reset link sent! Please check your email.");
};
// WORLDWISE UPDATE PASSWORD

window.updateWorldwisePassword = async function() {

    const newPassword = document.getElementById("newPassword").value;

    if (newPassword.length < 6) {
        alert("Password must contain at least 6 characters.");
        return;
    }

    const { error } = await db.auth.updateUser({
        password: newPassword
    });

    if (error) {
        alert(error.message);
        return;
    }

    alert("Password updated successfully! You can now log in.");

    document.getElementById("passwordReset").style.display = "none";
    document.getElementById("login").style.display = "block";

};
// DETECT PASSWORD RESET LINK

document.addEventListener("DOMContentLoaded", async function() {

    const { data, error } = await db.auth.getSession();

    if (error) {
        console.error(error.message);
        return;
    }

    const session = data.session;

    if (
        session &&
        window.location.hash.includes("type=recovery")
    ) {

        document.getElementById("home").style.display = "none";
        document.getElementById("features").style.display = "none";
        document.getElementById("about").style.display = "none";
        document.getElementById("account").style.display = "none";
        document.getElementById("login").style.display = "none";
        document.getElementById("dashboard").style.display = "none";

        document.getElementById("passwordReset").style.display = "block";

        document.getElementById("passwordReset").scrollIntoView({
            behavior: "smooth"
        });

    }

});
// WORLDWISE UNIVERSAL QUIZ FEEDBACK SYSTEM

/**
 * @param {boolean} correct
 * @param {HTMLElement} feedbackElement
 */
window.showUniversalQuizFeedback = function(correct, feedbackElement) {

    if (!feedbackElement) return;

    if (correct) {

        feedbackElement.textContent = "🎉 HURRAY! Correct! Excellent work!";

        if (typeof window.showQuizGlitter === "function") {
            window.showQuizGlitter();
        }

        playQuizSound(true);

    } else {

        feedbackElement.textContent = "😔 Oops! Incorrect. Keep learning!";

        playQuizSound(false);
    }
};
// WORLDWISE FORGOT PASSWORD

window.resetWorldwisePassword = async function() {

    const email = localStorage.getItem("worldwiseRememberedEmail");

    if (!email) {
        alert("No saved email found. Please register or log in first.");
        return;
    }

    try {

        const { error } = await db.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin
        });

        if (error) {
            alert(error.message);
            return;
        }

        alert("Password reset link sent! Please check your Gmail.");

    } catch(error) {

        alert("Error: " + error.message);

    }

};
// WORLDWISE SAVE NEW PASSWORD

document.getElementById("saveNewPassword").addEventListener("click", async function() {

    const password = document.getElementById("resetNewPassword").value;
    const confirmPassword = document.getElementById("resetConfirmPassword").value;

    if (password.length < 6) {
        alert("Password must contain at least 6 characters.");
        return;
    }

    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    const { error } = await db.auth.updateUser({
        password: password
    });

    if (error) {
        alert(error.message);
        return;
    }

    alert("Your WORLDWISE password has been changed successfully!");

    document.getElementById("resetPasswordSection").style.display = "none";
});

/* ==========================================
   WORLDWISE EXAMINATION CENTRE — CBT PRACTICE
   Starter question bank. Add reviewed questions
   before presenting this as a full past-question bank.
========================================== */
(function () {
    const questionBank = {
        English: [
            { q: "Choose the word nearest in meaning to “brief”.", options: [" lengthy", "short", "unclear", "difficult"], answer: 1, explanation: "Brief means short in duration or length." },
            { q: "Which of these is a noun?", options: ["Quickly", "Beautiful", "Teacher", "Run"], answer: 2, explanation: "A teacher is a person, and nouns name people, places, things or ideas." },
            { q: "Choose the correctly punctuated sentence.", options: ["Where are you.", "Where are you?", "where are you?", "Where are you!"], answer: 1, explanation: "A direct question ends with a question mark." },
            { q: "The plural form of “child” is ____.", options: ["Childs", "Childes", "Children", "Childrens"], answer: 2, explanation: "Children is the irregular plural of child." },
            { q: "Choose the opposite of “ancient”.", options: ["Old", "Modern", "Historic", "Former"], answer: 1, explanation: "Modern is the opposite of ancient." }
        ],
        Mathematics: [
            { q: "Evaluate 12 × 8.", options: ["86", "92", "96", "108"], answer: 2, explanation: "12 multiplied by 8 equals 96." },
            { q: "What is 25% of 200?", options: ["25", "40", "50", "75"], answer: 2, explanation: "25% is one quarter; 200 ÷ 4 = 50." },
            { q: "Solve: 3x = 21.", options: ["6", "7", "8", "9"], answer: 1, explanation: "Divide both sides by 3: x = 7." },
            { q: "Find the perimeter of a square with side 5 cm.", options: ["10 cm", "15 cm", "20 cm", "25 cm"], answer: 2, explanation: "Perimeter = 4 × side = 4 × 5 = 20 cm." },
            { q: "Express 0.75 as a fraction in its simplest form.", options: ["1/2", "2/3", "3/4", "4/5"], answer: 2, explanation: "0.75 = 75/100 = 3/4." }
        ],
        Biology: [
            { q: "What is the basic structural and functional unit of life?", options: ["Tissue", "Organ", "Cell", "System"], answer: 2, explanation: "The cell is the basic structural and functional unit of life." },
            { q: "Which cell organelle controls most cell activities?", options: ["Nucleus", "Vacuole", "Cell wall", "Ribosome"], answer: 0, explanation: "The nucleus contains genetic material and helps control cell activities." },
            { q: "Which process releases energy from food in cells?", options: ["Photosynthesis", "Respiration", "Transpiration", "Excretion"], answer: 1, explanation: "Cellular respiration releases energy from food." },
            { q: "Which of these is a producer in a food chain?", options: ["Goat", "Grass", "Lion", "Mushroom"], answer: 1, explanation: "Green plants such as grass make their own food through photosynthesis." },
            { q: "The movement of water through a selectively permeable membrane is called ____.", options: ["Diffusion", "Osmosis", "Active transport", "Evaporation"], answer: 1, explanation: "Osmosis is the movement of water across a selectively permeable membrane." }
        ]
    };

    let selectedExam = "JAMB";
    let activeQuestions = [];
    let currentQuestion = 0;
    let answers = {};
    let secondsLeft = 15 * 60;
    let timerHandle = null;
    let submitted = false;

    const byId = id => document.getElementById(id);
    const show = (id, visible) => {
        const el = byId(id);
        if (el) el.style.display = visible ? "block" : "none";
    };

    window.openExamHub = function () {
        show("educationCentre", false);
        show("examHub", true);
        show("examSetup", false);
        show("cbtScreen", false);
        show("cbtResult", false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.closeExamHub = function () {
        stopTimer();
        show("examHub", false);
        show("educationCentre", true);
        show("examSetup", false);
        show("cbtScreen", false);
        show("cbtResult", false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.selectExam = function (exam) {
        selectedExam = exam;
        byId("selectedExamTitle").textContent = exam + " Practice Setup";
        show("examSetup", true);
        show("cbtScreen", false);
        show("cbtResult", false);
        byId("examSetup").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    window.startWorldwiseCBT = function () {
        const subject = byId("examSubject").value;
        activeQuestions = (questionBank[subject] || []).slice();
        if (!activeQuestions.length) {
            alert("There are no starter questions for this subject yet.");
            return;
        }
        currentQuestion = 0;
        answers = {};
        submitted = false;
        secondsLeft = 15 * 60;
        byId("cbtExamLabel").textContent = selectedExam + " • " + subject;
        show("examSetup", false);
        show("cbtResult", false);
        show("cbtScreen", true);
        renderCBTQuestion();
        updateTimerDisplay();
        stopTimer();
        timerHandle = window.setInterval(() => {
            secondsLeft -= 1;
            updateTimerDisplay();
            if (secondsLeft <= 0) submitWorldwiseCBT(true);
        }, 1000);
        byId("cbtScreen").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    function updateTimerDisplay() {
        const mins = Math.floor(secondsLeft / 60);
        const secs = secondsLeft % 60;
        byId("cbtTimer").textContent =
            String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
        byId("cbtTimer").classList.toggle("timer-warning", secondsLeft <= 60);
    }

    function renderCBTQuestion() {
        const item = activeQuestions[currentQuestion];
        byId("cbtQuestionCount").textContent =
            "Question " + (currentQuestion + 1) + " of " + activeQuestions.length;
        byId("cbtAnsweredCount").textContent =
            Object.keys(answers).length + " answered";
        byId("cbtQuestionText").textContent = item.q;
        byId("cbtProgress").style.width =
            (((currentQuestion + 1) / activeQuestions.length) * 100) + "%";
        const options = byId("cbtOptions");
        options.innerHTML = "";
        item.options.forEach((option, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "cbt-option" + (answers[currentQuestion] === index ? " selected" : "");
            button.innerHTML = "<span>" + String.fromCharCode(65 + index) + "</span>";
            const label = document.createElement("strong");
            label.textContent = option.trim();
            button.appendChild(label);
            button.addEventListener("click", () => {
                if (submitted) return;
                answers[currentQuestion] = index;
                renderCBTQuestion();
            });
            options.appendChild(button);
        });
        byId("cbtNextButton").textContent =
            currentQuestion === activeQuestions.length - 1 ? "Review answers →" : "Next question →";
        byId("cbtAnsweredCount").textContent =
            Object.keys(answers).length + " answered";
    }

    window.moveCBTQuestion = function (direction) {
        if (direction > 0 && currentQuestion === activeQuestions.length - 1) {
            const unanswered = activeQuestions.length - Object.keys(answers).length;
            if (unanswered && !confirm("You have " + unanswered + " unanswered question(s). Review or continue to submit?")) {
                return;
            }
            submitWorldwiseCBT(false);
            return;
        }
        currentQuestion = Math.max(0, Math.min(activeQuestions.length - 1, currentQuestion + direction));
        renderCBTQuestion();
    };

    window.submitWorldwiseCBT = function (autoSubmitted) {
        if (submitted || !activeQuestions.length) return;
        if (!autoSubmitted && !confirm("Submit your answers now?")) return;
        submitted = true;
        stopTimer();
        let score = 0;
        activeQuestions.forEach((item, index) => {
            if (answers[index] === item.answer) score++;
        });
        const percent = Math.round((score / activeQuestions.length) * 100);
        byId("cbtScoreText").textContent =
            score + " / " + activeQuestions.length + " correct • " + percent + "%";
        byId("cbtResultMessage").textContent = autoSubmitted
            ? "Time is up. Review the explanations and keep practising."
            : "Your practice has been marked. Review the explanations as you study.";
        const result = byId("cbtResult");
        result.querySelectorAll(".cbt-review-item").forEach(el => el.remove());
        activeQuestions.forEach((item, index) => {
            const review = document.createElement("div");
            review.className = "cbt-review-item";
            const chosen = answers[index] === undefined ? "Not answered" :
                String.fromCharCode(65 + answers[index]) + ". " + item.options[answers[index]];
            const correct = String.fromCharCode(65 + item.answer) + ". " + item.options[item.answer];
            const heading = document.createElement("strong");
            heading.textContent = (index + 1) + ". " + item.q;
            const yourAnswer = document.createElement("p");
            yourAnswer.textContent = "Your answer: " + chosen;
            const correctAnswer = document.createElement("p");
            correctAnswer.textContent = "Correct answer: " + correct;
            const explanation = document.createElement("small");
            explanation.textContent = item.explanation;
            review.append(heading, yourAnswer, correctAnswer, explanation);
            result.insertBefore(review, result.querySelector(".exam-primary"));
        });
        show("cbtScreen", false);
        show("cbtResult", true);
        result.scrollIntoView({ behavior: "smooth", block: "start" });
        try {
            const history = JSON.parse(localStorage.getItem("worldwiseCBTHistory") || "[]");
            history.unshift({ exam: selectedExam, score, total: activeQuestions.length, percent, date: new Date().toISOString() });
            localStorage.setItem("worldwiseCBTHistory", JSON.stringify(history.slice(0, 30)));
        } catch (error) {
            console.warn("Could not save local CBT history:", error);
        }
    };

    window.restartWorldwiseCBT = function () {
        show("cbtResult", false);
        show("examSetup", true);
        byId("examSetup").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    function stopTimer() {
        if (timerHandle) {
            window.clearInterval(timerHandle);
            timerHandle = null;
        }
    }
})();



// WORLDWISE DASHBOARD NAVIGATION AND SEARCH
window.showDashboardHome = function () {
    const grid = document.getElementById("dashboardFeatureGrid");
    const banner = document.querySelector(".dashboard-banner");
    const heading = document.querySelector(".dashboard-section-heading");
    const continueBox = document.querySelector(".continue-learning");
    const moduleView = document.getElementById("dashboardModuleView");
    [grid, banner, heading, continueBox].forEach(el => { if (el) el.style.display = ""; });
    if (moduleView) moduleView.style.display = "none";
    document.querySelectorAll("[data-dashboard-link]").forEach(link => link.classList.remove("active"));
    const homeLink = document.querySelector('[data-dashboard-link="home"]');
    if (homeLink) homeLink.classList.add("active");
    document.getElementById("dashboard").style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
};

window.openDashboardModule = function (moduleName) {
    const icons = {
        "Global Opportunities": "🎓",
        "Skills Academy": "💻",
        "Language Centre": "🌐",
        "Personal Assistant": "📅"
    };
    ["dashboardFeatureGrid", "dashboardNoResults"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });
    [document.querySelector(".dashboard-banner"), document.querySelector(".dashboard-section-heading"), document.querySelector(".continue-learning")].forEach(el => {
        if (el) el.style.display = "none";
    });
    const view = document.getElementById("dashboardModuleView");
    document.getElementById("dashboardModuleIcon").textContent = icons[moduleName] || "🌍";
    document.getElementById("dashboardModuleTitle").textContent = moduleName;
    document.getElementById("dashboardModuleDescription").textContent =
        "The " + moduleName + " space is part of the WORLDWISE roadmap. We will build this section next.";
    view.style.display = "block";
    document.querySelectorAll("[data-dashboard-link]").forEach(link => link.classList.remove("active"));
    const key = {"Global Opportunities":"opportunities","Skills Academy":"skills","Language Centre":"languages","Personal Assistant":"assistant"}[moduleName];
    const activeLink = document.querySelector('[data-dashboard-link="' + key + '"]');
    if (activeLink) activeLink.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
};

(function setupWorldwiseDashboardSearch() {
    const input = document.getElementById("dashboardSearchInput");
    const button = document.getElementById("dashboardSearchButton");
    if (!input) return;
    function filterCards() {
        const query = input.value.trim().toLowerCase();
        const cards = Array.from(document.querySelectorAll("#dashboardFeatureGrid .dashboard-card"));
        let shown = 0;
        cards.forEach(card => {
            const content = (card.innerText + " " + (card.dataset.search || "")).toLowerCase();
            const match = !query || content.includes(query);
            card.style.display = match ? "" : "none";
            if (match) shown++;
        });
        const noResults = document.getElementById("dashboardNoResults");
        if (noResults) noResults.style.display = shown ? "none" : "block";
    }
    input.addEventListener("input", filterCards);
    if (button) button.addEventListener("click", filterCards);
})();
