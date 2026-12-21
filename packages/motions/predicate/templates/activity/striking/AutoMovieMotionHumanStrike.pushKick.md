# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead-foot push kick through the kick template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.pushKick` forwards `props` to `kick` with `leg: 'lead'` and `technique: 'push'` (`ball` effector), leaving lead-leg thrust extension and hip drive to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-pushKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the ball of the left foot on the abdomen at `impact`, and the left foot off the floor there.
