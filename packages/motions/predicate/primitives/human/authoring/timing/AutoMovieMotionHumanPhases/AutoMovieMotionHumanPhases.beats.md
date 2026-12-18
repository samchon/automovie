# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

## @evidence ../../../../../../src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

The primitive supplies IBeats to `src/primitives/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.beats` and binds the occurrence. The compiler validates count, meter and accent positions and indexes the accents in `src/internal/beat-clock/compileHumanBeatClock.ts#compileHumanBeatClock`. Its binding invokes `src/internal/beat-clock/readHumanBeatTimes.ts#readHumanBeatTimes` on the occurrence, checks positive intervals and builds the bars, spans and accented times. The SDK returns the clock result including any usable prefix on refusal.
