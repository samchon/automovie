# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a scalar span progress reader through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.progress for the authored ends and profile; the Motion compiler returns the progress function or coincidence refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.prepareProgress delegates directly to AutoMovieMotionTimingCompiler.progress and its prepareHumanPhaseProgress service, computing no easing or span arithmetic locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.prepareProgress reads how far a span has progressed. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("prepareProgress reads progress held at both ends, linear or minimum-jerk either way, and refuses coincident ends") asserts a linear span from 2 to 6 reads 0, 0.5 and 1 at 2, 4 and 6 and holds 0 and 1 outside; a minimum-jerk span from 6 to 2 reads 0 at 6, 1 at 2, 0.5 at 4 and 10s^3 - 15s^4 + 6s^5 at s = 0.25, symmetric about its middle; a span from 0 to -2 rises from 0 to 1; and equal ends of 3 are refused on to with a null value.
