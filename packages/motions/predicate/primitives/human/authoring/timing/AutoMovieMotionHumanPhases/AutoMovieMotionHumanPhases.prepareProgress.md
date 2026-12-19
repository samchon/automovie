# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a scalar span progress reader through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.progress for the authored ends and profile; the Motion compiler returns the progress function or coincidence refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.prepareProgress delegates directly to AutoMovieMotionTimingCompiler.progress and its prepareHumanPhaseProgress service, computing no easing or span arithmetic locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.prepareProgress declares: Prepares a scalar span progress reader through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.progress for the authored ends and profile; the Motion compiler returns the progress function or coincidence refusal. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
