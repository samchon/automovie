# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.preparePaced

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Binds the template's prepare callback to the Motion compiler's pacing service through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.paced and returns the occurrence result.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.preparePaced forwards the callback unchanged to AutoMovieMotionTimingCompiler.paced, which delegates to the compiler's compilePacedHumanPhases service; the primitive performs no tempo scaling or retry itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.preparePaced declares: Binds the template's prepare callback to the Motion compiler's pacing service through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.paced and returns the occurrence result. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
