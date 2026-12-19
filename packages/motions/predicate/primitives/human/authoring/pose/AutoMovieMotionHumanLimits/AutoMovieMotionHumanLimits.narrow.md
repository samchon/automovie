# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props }; the Motion compiler's jointLimits operation checks the ranges against the body's own and holds them over the window when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.narrow wraps the caller's ranges and instants under the jointLimits tag; it compares, times and clamps nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.narrow narrows joints over a window, as a cast does. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("narrow declares ranges the compiled action holds over its window, refusing an inverted or widened range") asserts the declaration, compiles it as a part over a 0.6 s cast phase and a 0.4 s free phase and asserts the motion's limits are exactly the left elbow's narrowed ranges from 0 to 0.6 s, and that an inverted flexion range of 40 to 30 and a flexion widened to 160 are each refused as a parameter finding on operands[0].props.joints.leftLowerArm.flexion.
