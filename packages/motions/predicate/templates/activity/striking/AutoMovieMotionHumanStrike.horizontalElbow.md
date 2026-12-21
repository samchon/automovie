# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear horizontal elbow strike through the close-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.horizontalElbow` forwards `props` to `closeStrike` with `arm: 'rear'` and `technique: 'horizontalElbow'` (`elbow` effector), leaving transverse elbow arc and shoulder turn to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-horizontalElbow` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.
