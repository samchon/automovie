# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It exposes the set-down action's prepared cut table for authoring or chaining, cloned from the declared `PUT_DOWN_CUTS` policy.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper besides `structuredClone` on `src/internal/put-down/PUT_DOWN_CUTS.ts#PUT_DOWN_CUTS`; it performs no calculation, and the Motion compiler applies the cuts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.putDownCuts` keeps its promise: Motion template. It exposes the set-down action's prepared cut table for authoring or chaining, cloned from the declared `PUT_DOWN_CUTS` policy. The namespace SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (bringFeatures, handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
