# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanGesture.IStroke clock and operation declarations by calling src/internal/human-gesture/declareHumanGesture.ts#declareHumanGesture; the Motion compiler solves the gesture strokes and pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke delegates to declareHumanGesture and its declareGestureArm, declareGestureJoints, declareGestureTouch and declareGestureEmblem declaration builders, using GESTURE_ARM/STROKE/TEMPO data; those helpers only emit phase and operand declarations and no solver runs.
