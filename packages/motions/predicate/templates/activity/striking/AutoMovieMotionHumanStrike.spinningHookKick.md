# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningHookKick.params hook rear spin preset onto the authored params and forwards to playFootStrike, deriving no turn path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.spinningHookKick: Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery. The feature case `strike-row-spinningHookKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the right heel on the abdomen at `impact`, and the right foot off the floor there.
