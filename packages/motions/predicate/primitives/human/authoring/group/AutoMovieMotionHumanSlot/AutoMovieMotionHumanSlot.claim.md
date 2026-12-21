# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `claim` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing tests in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts` — `"claim and frame declare site reservations and station targets"` and `"grip claim without an entered grip and station frame resolution are refused explicitly"` — verify `AutoMovieMotionHumanSlot.claim` declarations, program admission, and explicit compiler refusals through `AutoMovieCompiler.motion`.
