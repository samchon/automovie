# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It constructs the literal `{ instrument: { type: "strings", prop } }` parameter object and calls `src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`. No calculation is made here; the Motion compiler solves the score hands and timing.
