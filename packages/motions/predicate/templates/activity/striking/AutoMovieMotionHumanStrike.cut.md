# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Cut from above with the edge travelling down the target frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fencing.cut receives the overhead line and the negative Y direction in the target frame.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-strike-cut` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` cuts with a sword taken in the right hand at a point 1 m ahead at chest height, and requires `strokeStart`, `stroke` and `strokeEnd` in that order, the sword's edge on that point at `stroke` and lower there than at `strokeStart`, and the hand still gripping the sword at `stroke`.
