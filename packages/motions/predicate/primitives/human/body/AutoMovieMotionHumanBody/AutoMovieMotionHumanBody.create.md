# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's body through its own createResult wrapper over src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile and returns the prepared body or throws a RangeError for a refused quiet stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.create calls AutoMovieMotionHumanBody.createResult, which delegates body construction to the Motion compiler's create service; the wrapper only turns the compiler finding into a RangeError or returns its value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBody.create declares: Prepares the performer's body through its own createResult wrapper over src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile and returns the prepared body or throws a RangeError for a refused quiet stance. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
