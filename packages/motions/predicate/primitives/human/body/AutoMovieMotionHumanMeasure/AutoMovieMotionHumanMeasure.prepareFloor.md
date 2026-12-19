# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of the floor height under the entered feet through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the floor query on the body's measure source.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.prepareFloor delegates to AutoMovieMotionBodyCompiler.compile and returns the compiler's floor reader; ankle selection occurs in the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.prepareFloor declares: Prepares the reader of the floor height under the entered feet through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the floor query on the body's measure source. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
