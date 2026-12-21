# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the spinning rear elbow through the close-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.spinningElbow` passes `spinning(props)` (`180`/`360` degree trunk yaw signed by `turn`) into `closeStrike` with `arm: 'rear'` and `technique: 'spinningElbow'` (`elbow` effector); pivot support and arm path belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-spinningElbow` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.
