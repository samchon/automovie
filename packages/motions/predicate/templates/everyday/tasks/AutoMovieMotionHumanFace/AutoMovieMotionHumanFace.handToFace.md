# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.handToFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Plays a daily hand-to-face task through src/internal/face-gestures/playFaceTask.ts#playFaceTask for the authored kind, prop, hand, point, aim, hold and manner, composing per-row face tasks from order rows and hand or held effectors for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.handToFace calls playFaceTask, which assembles the face-region target, approach, stroke and return declarations from HABIT_ROWS and authored parameters; the Motion compiler solves the hand path and face contact.
