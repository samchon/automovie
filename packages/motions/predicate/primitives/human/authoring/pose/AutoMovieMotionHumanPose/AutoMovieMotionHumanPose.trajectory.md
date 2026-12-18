# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares an adaptive knot trajectory reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the trajectory query with the authored window and sample law; the Motion compiler fits the knots.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.trajectory passes the sample function to AutoMovieMotionPoseCompiler.compile and returns its reader; adaptive knot placement and tolerance checks run in the compiler, not in the primitive.
