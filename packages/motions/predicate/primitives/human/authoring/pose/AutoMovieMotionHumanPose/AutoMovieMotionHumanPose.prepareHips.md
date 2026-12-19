# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of hip joint world positions through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the hips query; the Motion compiler places the hips from the posture root and attitude.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareHips delegates to AutoMovieMotionPoseCompiler.compile and returns its reader, keeping all joint placement in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareHips declares: Prepares the reader of hip joint world positions through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the hips query; the Motion compiler places the hips from the posture root and attitude. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.
