# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares an adaptive knot trajectory reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the trajectory query with the authored window and sample law; the Motion compiler fits the knots.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.trajectory passes the sample function to AutoMovieMotionPoseCompiler.compile and returns its reader; adaptive knot placement and tolerance checks run in the compiler, not in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.trajectory follows a sampled value over a window. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("trajectory follows its sampled value within tolerance and holds its ends") samples sin 3t and t squared over 0 to 2 s and asserts every component read at 500 points per second lies within the film refinement tolerance of the sample, and that reads before the window equal the start and after it equal the end.
