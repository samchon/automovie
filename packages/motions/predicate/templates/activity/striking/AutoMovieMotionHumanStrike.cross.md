# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.cross.params preset over the authored params and forwards to playPunch, computing no cross trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.cross: Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `cross`) exercises `AutoMovieMotionHumanStrike.cross` directly and asserts that strike row cross prepares its named blow and reports the hit events.
