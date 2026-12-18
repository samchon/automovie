# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's body with its range, geometry and quiet-stance checks through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the create query with the rig, profile, anthropometry and optional sex.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.createResult returns the result of AutoMovieMotionBodyCompiler.compile and its createHumanBody service; the primitive itself validates nothing and computes no shoulder stance.
