# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.roundKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear shin round kick through the kick template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.roundKick` forwards `props` to `kick` with `leg: 'rear'` and `technique: 'round'` (`shin` effector), leaving hip turnover and roundhouse sweep to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-roundKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order and the right foot off the floor at `impact`.
