# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the dialogue cue track from src/internal/motion-compiler/film/cues/placeDialogueCues.ts#placeDialogueCues for the authored lines, accents and phrase endings; the Motion compiler places the instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.dialogue forwards its lines to the Motion compiler's placeDialogueCues service and returns its track or refusal without scanning or measuring speech timing.
