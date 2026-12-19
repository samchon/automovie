# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead backfist whip through the punch template with its row preset; the compiler solves the hand-back arc and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.backfist.params backfist lead preset over the authored params and forwards to playPunch, deriving no arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.backfist: Composes the lead backfist whip through the punch template with its row preset; the compiler solves the hand-back arc and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `backfist`) exercises `AutoMovieMotionHumanStrike.backfist` directly and asserts that strike row backfist prepares its named blow and reports the hit events.
