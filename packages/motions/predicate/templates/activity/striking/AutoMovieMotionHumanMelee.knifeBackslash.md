# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeBackslash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose a backhand knife slash from the off side through Fencing.cut.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fencing receives the weapon site, windup and target-local direction. The compiler fits the held stroke.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-knifeBackslash` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` backslashes a knife taken in the right hand at a point 1 m ahead at chest height and requires `strokeStart`, `stroke` and `strokeEnd` in that order with the right hand still gripping the knife at `stroke`.
