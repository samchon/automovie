# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored lines, accents, phrase ends and marks to the compiler entry point `AutoMovieMotionCueCompiler.dialogue`, which places the instants or refuses a line, and returns that result unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.dialogue only forwards its lines to `AutoMovieMotionCueCompiler.dialogue`; it scans, orders or measures no speech timing itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.dialogue returns a dialogue track in film order across the lines, with each line's `lineStart`, `accent`s, `phraseEnd`s, named marks and `lineEnd`. The public SDK tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` check this. "places dialogue cues across lines, with id-local twins before later lines" checks the order across two lines given out of order, the id-local twin cues, and that a second call returns the same track. "refuses a dialogue cue outside its line and keeps the complete lines before it" checks the refusal of a phrase end outside its line, a repeated line id and a mark without a line id, at their paths, and that the complete lines before the refused one are kept. "refuses a dialogue mark that repeats or falls outside its line" checks those two mark refusals, and that an empty script gives an empty track.
