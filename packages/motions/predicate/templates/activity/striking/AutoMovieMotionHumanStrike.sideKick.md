# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.sideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead sideways heel thrust through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.sideKick` forwards `props` to `footStrike` with `leg: 'lead'` and `technique: 'side'` (`heel` effector), leaving chambering and lateral heel thrust to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-sideKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the left heel on the abdomen at `impact`, and the left foot off the floor there.
