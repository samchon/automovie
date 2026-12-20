# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose a level club swing from the club-hand side through Fencing.cut with strike tip and edge.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fencing receives the weapon site, windup and target-local direction. The compiler fits the held stroke.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-club-swing` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` swings a baton taken in the right hand at a point 1 m ahead at chest height and requires the baton's striking site on that point at `stroke` with the hand still gripping it.
