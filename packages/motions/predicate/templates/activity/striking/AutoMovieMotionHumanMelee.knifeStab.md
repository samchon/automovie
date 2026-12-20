# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose a forward point-first knife thrust through Fencing.thrust.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fencing receives the weapon site, windup and target-local direction. The compiler fits the held stroke.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-knife-stab` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` stabs with a knife taken by its grip in the right hand at a point 1 m ahead at chest height and requires the knife's point on that point at `stroke` with the hand still gripping it.
