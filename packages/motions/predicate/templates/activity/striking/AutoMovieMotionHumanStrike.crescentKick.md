# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.crescentKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear outer crescent sweep through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.crescentKick` forwards `props` to `footStrike` with `leg: 'rear'` and `technique: 'crescent'` (`sole` effector), leaving sweeping hip arc and balance to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-crescentKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right sole on the abdomen at `impact`, and the right foot off the floor there.
