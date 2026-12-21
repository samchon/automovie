# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningBackfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the spinning rear backfist through the close-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.spinningBackfist` passes `spinning(props)` (`180`/`360` degree trunk yaw signed by `turn`) into `closeStrike` with `arm: 'rear'` and `technique: 'spinningBackfist'` (`handBack` effector); turn timing and strike arc are compiler-owned.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-spinningBackfist` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the back of the right hand on the chin at `impact`.
