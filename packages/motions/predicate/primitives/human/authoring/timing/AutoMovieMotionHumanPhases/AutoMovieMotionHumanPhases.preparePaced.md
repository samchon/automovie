# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.preparePaced

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Binds the template's prepare callback to the Motion compiler's pacing service through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.paced and returns the occurrence result.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.preparePaced forwards the callback unchanged to AutoMovieMotionTimingCompiler.paced, which delegates to the compiler's compilePacedHumanPhases service; the primitive performs no tempo scaling or retry itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.preparePaced paces a template's own seconds by the occurrence tempo. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("preparePaced scales nominal seconds by the occurrence tempo and returns the callback's refusal unchanged") asserts that under tempo 1.5 the callback receives the occurrence's subject and tempo and its scale turns 0.4 s into 0.6 s, and that a callback refusal comes back with a null value and the same findings.
