# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored tempo, start, count and meter to the compiler entry point `AutoMovieMotionCueCompiler.beats`, which places the beat and downbeat cues or refuses the track, and returns that result unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.beats only forwards its argument to `AutoMovieMotionCueCompiler.beats`; it computes no beat second, downbeat or interval check itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.beats returns a beat track with a `beat` at every beat and a `downbeat` listed first at each bar's first beat, or refuses a track it cannot store. The public SDK tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` check this. "makes every beat a downbeat in one and a lone beat at its second" checks that a meter of one makes every beat a downbeat and that a single beat lands at its start second, even at the least positive tempo. "keeps a fractional tempo's phase for the engine's indexed readers" checks the cue seconds from a negative start, and checks that `AutoMovieCoreSchedule` finds the second beat and downbeat in the track. "refuses a beat track past array capacity before emitting it" checks the refusal on `count` with no partial track.
