# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.handToFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Plays a daily hand-to-face task through src/internal/face-gestures/playFaceTask.ts#playFaceTask for the authored kind, prop, hand, point, aim, hold and manner, composing per-row face tasks from order rows and hand or held effectors for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.handToFace calls playFaceTask, which assembles the face-region target, approach, stroke and return declarations from HABIT_ROWS and authored parameters; the Motion compiler solves the hand path and face contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.handToFace declares: Plays a daily hand-to-face task through src/internal/face-gestures/playFaceTask.ts#playFaceTask for the authored kind, prop, hand, point, aim, hold and manner, composing per-row face tasks from order rows and hand or held effectors for the Motion compiler. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") exercises this behavior through the public SDK and checks the compiled result.
