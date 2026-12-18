# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares beat, bar and accent times from the authored tempo or cue source through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.beats and applies the compiler's binder to the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beats calls AutoMovieMotionTimingCompiler.beats, the public compiler timing entry backed by compileHumanBeatClock and readHumanBeatTimes; the primitive performs no tempo division, cue scanning or beat validation itself.
