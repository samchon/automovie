# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.teep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Drive the ball of the rear foot into the target and recover.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.teep` forwards `props` to `kick` with `leg: 'rear'` and `technique: 'push'` (`ball` effector), leaving rear front-kick extension and recovery to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-teep` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the ball of the right, rear foot on the abdomen at `impact`, and the right foot off the floor there.
