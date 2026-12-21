# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachWrap.ts#declareHumanReachWrap`, which chooses the chest region from the side and returns a literal `reachArm` declaration with a `keep` rule; it calculates no position, path or gap.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.wrap takes one arm around a partner from behind and lays its palm on the partner's same-side chest. The case `reach-wrap-from-behind` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` exercises this through `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on two `m-average` performers. On HEAD, the case fails with a `motion.reach` service refusal on `$.reach.right` ("The arm needs an additional posture, bend, hand or clearance solve.").
