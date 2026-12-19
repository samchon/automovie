# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Measures the straight leg from the hip to the authored ankle or sole endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the leg query.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.leg calls AutoMovieMotionBodyCompiler.compile with the leg query and returns its measureHumanLeg value; no body segment arithmetic is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.leg declares: Measures the straight leg from the hip to the authored ankle or sole endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the leg query. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
