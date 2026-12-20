# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fencing receives the weapon site, windup and target-local direction. The compiler fits the held stroke.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-knife-stab-overhand` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` stabs overhand with a knife taken by its reverse grip in the right hand at a point 1 m ahead at chest height and requires the knife's point on that point at `stroke` with the hand still gripping it.
