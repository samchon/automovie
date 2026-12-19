# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the beat cue track or refusal from src/internal/motion-compiler/film/cues/placeBeatCues.ts#placeBeatCues for the authored tempo, start, count and meter; the Motion compiler places the cue instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.beats delegates directly to the Motion compiler's placeBeatCues service and computes no beat seconds, downbeats or interval validation itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.beats declares: Returns the beat cue track or refusal from src/internal/motion-compiler/film/cues/placeBeatCues.ts#placeBeatCues for the authored tempo, start, count and meter; the Motion compiler places the cue instants. The public SDK test test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts ("stand", "walk", "gesture") exercises this behavior through the public SDK and checks the compiled result.
