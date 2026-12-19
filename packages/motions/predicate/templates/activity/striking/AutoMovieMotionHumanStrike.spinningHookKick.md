# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningHookKick.params hook rear spin preset onto the authored params and forwards to playFootStrike, deriving no turn path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.spinningHookKick: Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `spinningHookKick`) exercises `AutoMovieMotionHumanStrike.spinningHookKick` directly and asserts that strike row spinningHookKick prepares its named blow and reports the hit events.
