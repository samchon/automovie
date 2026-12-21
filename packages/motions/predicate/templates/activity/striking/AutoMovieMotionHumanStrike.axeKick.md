# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.axeKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose dropping the raised rear heel through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.axeKick` forwards `props` to `footStrike` with `leg: 'rear'` and `technique: 'axe'` (`heel` effector), letting the compiler solve overhead leg lift and downward heel strike.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-axeKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the sternum of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right heel on the sternum at `impact` and lower there than at `launch`, and the right foot off the floor at `impact`.
