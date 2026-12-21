# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead-knee drive through the knee template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.leadKnee` forwards `props` to `knee` with `leg: 'lead'` and `name: 'leadKnee'`, leaving lead-knee elevation and support-foot stability to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-leadKnee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the left knee on the abdomen at `impact`, and the left foot off the floor there.
