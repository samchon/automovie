# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It constructs the literal `{ instrument: { type: "strings", prop } }` parameter object and calls `src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`. No calculation is made here; the Motion compiler solves the score hands and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.harp: Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper. No feature case plays it, because the archetypes offer no harp model to stage. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling harp prepares the authored passage on the harp") calls the template on the shared fixture, which stages no harp, with params cast past their type: prop `harp` and one note, pitch 69 at 0 s for 0.4 s, over 1 s. It checks only that a prepared motion is returned and that its end is after zero. It measures no pluck, string contact or timing, so the passage's promise is unmeasured.
