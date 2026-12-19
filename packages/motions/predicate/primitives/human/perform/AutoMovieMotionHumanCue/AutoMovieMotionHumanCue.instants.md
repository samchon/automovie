# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a track of published instants from src/internal/motion-compiler/film/cues/placeInstantCues.ts#placeInstantCues for the authored source and optional labels; the Motion compiler orders and labels them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.instants delegates to the Motion compiler's placeInstantCues service and performs no event filtering or time ordering locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.instants returns a sorted cue track for published instants and keeps only requested labels. The public SDK test 'sorts published instants by time and keeps only the requested labels' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts verifies stable time ordering, label filtering, empty sources and omitted labels, repeatability and deep equality across calls.
