# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a posture carried rigidly with a moving frame through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the carry query with the authored origin; the Motion compiler transforms the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareCarry returns the carry reader produced by AutoMovieMotionPoseCompiler.compile and computes no root or limb-goal transformation locally.
