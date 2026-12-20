# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Time the authored defensive movement against the placed attack from read through recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Weapon.defend names the placed attack and reaction phases. The compiler resolves their timing and outcome.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-defend-cover` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` has a partner 0.9 m ahead cover against a jab anchored `jab` at its chin and requires the defender's `read`, `set` and `recovered` in that order; the case `strike-defend-unplaced` requires a cover against `jab` with no such strike placed to be refused on `against` with that anchor.
