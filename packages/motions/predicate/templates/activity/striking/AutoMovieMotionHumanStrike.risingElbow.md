# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.risingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear rising elbow strike through the close-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.risingElbow` forwards `props` to `closeStrike` with `arm: 'rear'` and `technique: 'risingElbow'` (`elbow` effector), leaving upward elbow trajectory to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-risingElbow` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.
