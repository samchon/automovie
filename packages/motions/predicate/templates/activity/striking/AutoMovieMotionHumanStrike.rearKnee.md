# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear-knee drive through the knee template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.rearKnee` forwards `props` to `knee` with `leg: 'rear'` and `name: 'rearKnee'`, leaving rear-hip drive and standing-leg equilibrium to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-rearKnee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right knee on the abdomen at `impact`, and the right foot off the floor there.
