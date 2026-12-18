# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's body through its own createResult wrapper over src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile and returns the prepared body or throws a RangeError for a refused quiet stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.create calls AutoMovieMotionHumanBody.createResult, which delegates body construction to the Motion compiler's create service; the wrapper only turns the compiler finding into a RangeError or returns its value.
