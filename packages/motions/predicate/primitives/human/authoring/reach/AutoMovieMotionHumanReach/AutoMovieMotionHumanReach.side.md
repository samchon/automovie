# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a sided operation with a strain rule and the left and right alternatives; the Motion compiler compares the goals and chooses the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the `sided` operation carrying the given rule and both declared alternatives.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.side chooses, by its strain rule, the hand that takes a goal. The other hand stays put. The case `reach-side-nearer-hand` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on the `m-average` body after a stand. Both alternatives target a point ahead of the left shoulder. The case requires three things:

- the left palm lies within 1 cm of the point at `hold`;
- the right hand moves no more than 1 cm from where it hung;
- the play keeps the bounds every motion keeps.
