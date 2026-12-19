# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the floor heading of a rotation as src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.heading reads it; the primitive passes the rotation to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.heading is one call to AutoMovieMotionFrameCompiler.heading. The projection of the forward axis belongs to the frame compiler; the primitive holds no angle conversion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.heading reads the heading a world rotation faces on the floor. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("floor converts world and local points and heading projects the forward axis") calls heading on identity, positive and negative yaw rotations and a pitched rotation, checks 0, 90, -45 and 0 degrees respectively.
