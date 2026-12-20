# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Land the lead foot as the point strikes and return it by the end of recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Step.lunge uses the same stroke and recovery clock as Fencing.thrust.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-strike-lunge` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` lunges with a sword taken in the right hand at a point 1.8 m ahead at chest height, past the standing arm and blade, and requires the sword's point on that point at `stroke` with the hand still gripping it.
