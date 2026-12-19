# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a scalar span progress reader through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.progress for the authored ends and profile; the Motion compiler returns the progress function or coincidence refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.prepareProgress delegates directly to AutoMovieMotionTimingCompiler.progress and its prepareHumanPhaseProgress service, computing no easing or span arithmetic locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.prepareProgress prepares a clamped scalar progress reader with linear or minimum-jerk shape between two ends. The public SDK test 'reads scalar progress clamped at the ends with linear and minimum-jerk profiles' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verifies both profiles, end clamping, reversed direction, symmetry and refusal of equal ends at the to path.
