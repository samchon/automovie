# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.switchKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead shin switch round kick through the kick template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.switchKick` forwards `props` to `kick` with `leg: 'lead'` and `technique: 'round'` (`shin` effector), leaving switch-leg shin sweep and balance to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-switchKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order and the left, lead foot off the floor at `impact`.
