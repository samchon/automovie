# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Measures the straight arm from the shoulder to the authored wrist, palm or tip endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the arm query.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.arm dispatches the arm query to AutoMovieMotionBodyCompiler.compile and returns the compiler's measureHumanArm length without summing segments locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.arm declares: Measures the straight arm from the shoulder to the authored wrist, palm or tip endpoint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the arm query. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
