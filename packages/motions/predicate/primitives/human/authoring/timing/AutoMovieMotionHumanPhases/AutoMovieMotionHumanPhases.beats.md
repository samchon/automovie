# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares beat, bar and accent times from the authored tempo or cue source through src/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.beats and applies the compiler's binder to the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beats calls AutoMovieMotionTimingCompiler.beats, the public compiler timing entry backed by compileHumanBeatClock and readHumanBeatTimes; the primitive performs no tempo division, cue scanning or beat validation itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.beats prepares beat, bar and accent times and spans from a tempo or cue source. The public SDK tests 'reads tempo beats, bars, accents and spans, and refuses invalid clocks' and 'reads beat clocks from a cue track exactly or regularized and refuses missing or short tracks' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verify those arrays, exact and regularized cue clocks, and refusals for invalid clocks, missing tracks and short tracks.
