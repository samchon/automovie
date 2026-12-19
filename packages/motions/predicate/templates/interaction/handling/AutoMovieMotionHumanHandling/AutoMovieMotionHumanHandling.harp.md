# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It constructs the literal `{ instrument: { type: "strings", prop } }` parameter object and calls `src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`. No calculation is made here; the Motion compiler solves the score hands and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.harp` keeps its promise: Motion template. It composes an open-string harp passage as a play score, mapping the harp prop into a `strings` instrument declaration and forwarding the remaining notes and hands to the instrument-play helper. The namespace SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (bringFeatures, handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
