# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `claim` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanSlot.claim` keeps its promise: Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval. The slot promise supports the staged catch and baseball placement checked by `src/executable/cases/feature/catchFeatures.ts` (`catch-one-hand`) and `sportFeatures.ts` (`sport-baseball-*`); no dedicated slot case exists yet.
