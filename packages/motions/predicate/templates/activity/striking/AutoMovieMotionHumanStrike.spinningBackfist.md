# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningBackfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear backfist through the close-strike template with its row preset and pivot; the compiler solves the turning strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningBackfist.params spinningBackfist rear preset onto the authored params and calls playCloseStrike, without computing the turn.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.spinningBackfist: Composes the spinning rear backfist through the close-strike template with its row preset and pivot; the compiler solves the turning strike and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `spinningBackfist`) exercises `AutoMovieMotionHumanStrike.spinningBackfist` directly and asserts that strike row spinningBackfist prepares its named blow and reports the hit events.
