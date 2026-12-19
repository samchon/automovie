# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanGesture.IStroke clock and operation declarations by calling src/internal/human-gesture/declareHumanGesture.ts#declareHumanGesture; the Motion compiler solves the gesture strokes and pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke delegates to declareHumanGesture and its declareGestureArm, declareGestureJoints, declareGestureTouch and declareGestureEmblem declaration builders, using GESTURE_ARM/STROKE/TEMPO data; those helpers only emit phase and operand declarations and no solver runs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGesture.prepareStroke declares: Returns the four-phase gesture stroke clock and timed hand, head and trunk operations for the authored stroke options and optional point target. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts ("prepareStroke returns the four named phases and hand operations for its authored options", "prepareStroke adds the pointing operation only when a point target is authored") calls prepareStroke for left and right waves, checks the prepare/strokeStart/strokeEnd/retract phases and side-specific reach operations, checks changing count changes timing and repeated calls match, and checks only a point gesture with a target adds a reachPoint operation.
