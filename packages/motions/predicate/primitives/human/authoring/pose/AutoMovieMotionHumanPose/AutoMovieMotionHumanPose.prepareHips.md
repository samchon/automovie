# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of hip joint world positions through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the hips query; the Motion compiler places the hips from the posture root and attitude.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareHips delegates to AutoMovieMotionPoseCompiler.compile and returns its reader, keeping all joint placement in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareHips places both hip joints for a posture. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareResolve clamps a joint past its range and prepareHips puts both hip joints where the resolved posture shows them") asserts for the standing posture turned 40 degrees that each hip it reads lies within the film site tolerance of that side's upper-leg joint in the resolved pose.
