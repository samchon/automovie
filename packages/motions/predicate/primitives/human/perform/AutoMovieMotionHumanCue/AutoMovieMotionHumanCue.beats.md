# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the beat cue track or refusal from src/internal/motion-compiler/film/cues/placeBeatCues.ts#placeBeatCues for the authored tempo, start, count and meter; the Motion compiler places the cue instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.beats delegates directly to the Motion compiler's placeBeatCues service and computes no beat seconds, downbeats or interval validation itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanCue.beats declares a beat track with beat and downbeat cues from the authored tempo, count, meter and start second, and refuses nonpositive tempo, count or meter or an oversized track. The public SDK tests "makes every beat a downbeat in one and a lone beat at its second", "keeps a fractional tempo's phase for the engine's indexed readers" and "refuses a beat track past array capacity before emitting it" in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts check those cues and refusal through the public SDK.
