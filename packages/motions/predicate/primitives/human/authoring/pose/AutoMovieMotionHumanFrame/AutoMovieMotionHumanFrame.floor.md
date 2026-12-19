# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the horizontal floor frame that src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.floor prepares for the authored world origin and yaw; the primitive passes its two parameters to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.floor is one call to AutoMovieMotionFrameCompiler.floor. The frame and its coordinate readers are prepared by the frame compiler's own prepareHumanReferenceFloor; the primitive holds no transform.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.floor declares a floor frame at an origin and a heading, prepared by the frame compiler. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("floor converts world and local points and heading projects the forward axis") calls floor at an offset origin and yaw 0 and 90, checks origin, yaw and forward, world and local point and direction round trips, offset points, and that the turn quaternion rotates +Z to forward.
