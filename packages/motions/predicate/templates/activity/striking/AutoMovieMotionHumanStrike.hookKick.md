# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead hooked heel sweep through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.hookKick` forwards `props` to `footStrike` with `leg: 'lead'` and `technique: 'hook'` (`heel` effector), leaving lead-leg chambering and lateral hook sweep to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-hookKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the left heel on the abdomen at `impact`, and the left foot off the floor there.
