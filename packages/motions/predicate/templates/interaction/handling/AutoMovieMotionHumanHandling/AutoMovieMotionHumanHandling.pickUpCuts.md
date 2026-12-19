# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUpCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It exposes the pickup action's prepared cut table for an author or chain, cloned from the declared `PICKUP_CUTS` policy.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper beyond `structuredClone` on `src/internal/pickup/PICKUP_CUTS.ts#PICKUP_CUTS`; it computes no timing or placement, and the Motion compiler applies the declared cuts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.pickUpCuts: Motion template. It exposes the pickup action's prepared cut table for an author or chain, cloned from the declared `PICKUP_CUTS` policy. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling pickUpCuts returns a fresh pickup cut table") calls `pickUpCuts` twice. It requires the two results to be distinct objects with the same entries, and the table to have at least one entry, so an author's change to one copy cannot reach the action's own cuts.
