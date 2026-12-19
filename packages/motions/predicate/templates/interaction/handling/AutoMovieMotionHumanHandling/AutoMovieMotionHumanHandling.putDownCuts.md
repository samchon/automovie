# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It exposes the set-down action's prepared cut table for authoring or chaining, cloned from the declared `PUT_DOWN_CUTS` policy.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper besides `structuredClone` on `src/internal/put-down/PUT_DOWN_CUTS.ts#PUT_DOWN_CUTS`; it performs no calculation, and the Motion compiler applies the cuts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDownCuts: Motion template. It exposes the set-down action's prepared cut table for authoring or chaining, cloned from the declared `PUT_DOWN_CUTS` policy. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling putDownCuts returns a fresh put-down cut table") calls `putDownCuts` twice. It requires the two results to be distinct objects with the same entries, and the table to have at least one entry, so an author's change to one copy cannot reach the action's own cuts.
