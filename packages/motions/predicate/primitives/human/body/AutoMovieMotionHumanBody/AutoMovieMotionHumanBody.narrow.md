# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a body with narrowed joint axes through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the narrow query with the authored joint ranges.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.narrow delegates directly to AutoMovieMotionBodyCompiler.compile and the narrowHumanBody compiler service, which intersects the ranges; no clamping or range logic lives in the primitive.
