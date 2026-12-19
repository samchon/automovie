# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `claim` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSlot.claim: Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval. The public SDK test `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts` ("slot claim keeps the entity site, role and occupancy window") exercises `AutoMovieMotionHumanSlot.claim` directly and asserts that slot claim keeps the entity site, role and occupancy window.
