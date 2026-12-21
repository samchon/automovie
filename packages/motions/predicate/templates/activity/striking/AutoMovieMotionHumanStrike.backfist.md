# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead backfist whip through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.backfist` forwards `props` to `punch` with `hand: 'lead'` and `technique: 'backfist'` (`handBack` effector plus rear `Guard.hold`), leaving whip kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-backfist` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the back of the left hand on the chin at `impact`.
