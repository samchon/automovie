# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the spinning rear hook heel kick through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.spinningHookKick` passes `spinning(props)` (`180`/`360` degree trunk yaw signed by `turn`) into `footStrike` with `leg: 'rear'` and `technique: 'hook'` (`heel` effector); spin-kick balance and arc belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-spinningHookKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right heel on the abdomen at `impact`, and the right foot off the floor there.
