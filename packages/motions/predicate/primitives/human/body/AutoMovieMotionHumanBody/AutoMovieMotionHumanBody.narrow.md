# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a body with narrowed joint axes through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the narrow query with the authored joint ranges.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.narrow delegates directly to AutoMovieMotionBodyCompiler.compile and the narrowHumanBody compiler service, which intersects the ranges; no clamping or range logic lives in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBody.narrow declares: Returns a body with narrowed joint axes through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the narrow query with the authored joint ranges. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.test.ts ("a narrowed body holds a joint inside its narrowed range and leaves the rest free") exercises this behavior through the public SDK and checks the compiled result.
