# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the dialogue cue track from src/internal/motion-compiler/film/cues/placeDialogueCues.ts#placeDialogueCues for the authored lines, accents and phrase endings; the Motion compiler places the instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.dialogue forwards its lines to the Motion compiler's placeDialogueCues service and returns its track or refusal without scanning or measuring speech timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.dialogue returns dialogue cue tracks with line, accent, phrase and named mark cues at authored seconds. The public SDK tests 'places dialogue cues across lines, with id-local twins before later lines', 'refuses a dialogue cue outside its line and keeps the complete lines before it' and 'refuses a dialogue mark that repeats or falls outside its line' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts verify the ordered cues, id-local twins, deterministic replay, partial kept lines and refusals at the line, mark and duplicate-id paths.
