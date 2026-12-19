# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a posture carried rigidly with a moving frame through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the carry query with the authored origin; the Motion compiler transforms the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareCarry returns the carry reader produced by AutoMovieMotionPoseCompiler.compile and computes no root or limb-goal transformation locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareCarry moves a posture with the frame that carries it. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareCarry turns and moves a posture with its frame, its heading included") carries a posture with its root 1 m along X and a 10 degree heading from an unturned origin and asserts a frame raised 2 m and turned a quarter about +Y puts the root at -1 m along Z and 2 m higher with a 100 degree heading, and an unmoved frame leaves the root where it was.
