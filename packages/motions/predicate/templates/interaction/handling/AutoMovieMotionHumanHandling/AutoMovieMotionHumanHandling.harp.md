# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It constructs the literal `{ instrument: { type: "strings", prop } }` parameter object and calls `src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`. No calculation is made here; the Motion compiler solves the score hands and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.harp: Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling harp prepares the authored passage on the harp") exercises `AutoMovieMotionHumanHandling.harp` directly and asserts that handling harp prepares the authored passage on the harp.
