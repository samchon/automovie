# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a track of published instants from src/internal/motion-compiler/film/cues/placeInstantCues.ts#placeInstantCues for the authored source and optional labels; the Motion compiler orders and labels them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.instants delegates to the Motion compiler's placeInstantCues service and performs no event filtering or time ordering locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.instants declares: Returns a track of published instants from src/internal/motion-compiler/film/cues/placeInstantCues.ts#placeInstantCues for the authored source and optional labels; the Motion compiler orders and labels them. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
