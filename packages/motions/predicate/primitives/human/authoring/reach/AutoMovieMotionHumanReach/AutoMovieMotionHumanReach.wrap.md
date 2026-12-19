# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachWrap.ts#declareHumanReachWrap`, which chooses the chest region from the side and returns a literal `reachArm` declaration with a `keep` rule; it calculates no position, path or gap.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.wrap takes one arm around a partner from behind and lays its palm on the partner's same-side chest. The case `reach-wrap-from-behind` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` with two `m-average` performers, the partner standing 0.45 m ahead. The case requires three things:

- the right palm meets the partner's right chest at `hold`;
- the hand is back within 1 cm of where it started by the film's end;
- the play keeps the bounds every motion keeps, including clearance from the partner.

The case fails until #5404 is resolved: the compiler refuses the wrap on `groups[1][0].props.region` because the partner's chest lies 109.8 mm inside the wrapping forearm.
