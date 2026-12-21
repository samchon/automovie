# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear backward heel thrust through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.backKick` forwards `props` to `footStrike` with `leg: 'rear'` and `technique: 'back'` (`heel` effector), letting the compiler solve rearward thrust alignment and single-leg support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-backKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right heel on the abdomen at `impact`, and the right foot off the floor there.
