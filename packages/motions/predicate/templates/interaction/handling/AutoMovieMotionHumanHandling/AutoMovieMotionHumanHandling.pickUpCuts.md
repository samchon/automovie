# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUpCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It exposes the pickup action's prepared cut table for an author or chain, cloned from the declared `PICKUP_CUTS` policy.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper beyond `structuredClone` on `src/internal/pickup/PICKUP_CUTS.ts#PICKUP_CUTS`; it computes no timing or placement, and the Motion compiler applies the declared cuts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.pickUpCuts` keeps its promise: Motion template. It exposes the pickup action's prepared cut table for an author or chain, cloned from the declared `PICKUP_CUTS` policy. The namespace SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (bringFeatures, handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
