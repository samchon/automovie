# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.armada

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the capoeira spinning rear hook through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.armada` wraps `spinningHookKick(props)` under `name: 'armada'`, declaring the `180`/`360` degree yaw support keys and rear-leg `hook` strike while leaving turning balance and kicking trajectory to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-armada` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right heel on the abdomen at `impact`, and the right foot off the floor there.
