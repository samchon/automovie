# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares an adaptive knot trajectory reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the trajectory query with the authored window and sample law; the Motion compiler fits the knots.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.trajectory passes the sample function to AutoMovieMotionPoseCompiler.compile and returns its reader; adaptive knot placement and tolerance checks run in the compiler, not in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.trajectory declares: Prepares an adaptive knot trajectory reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the trajectory query with the authored window and sample law; the Motion compiler fits the knots. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.
