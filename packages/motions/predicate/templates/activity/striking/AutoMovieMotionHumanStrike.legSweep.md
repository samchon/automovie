# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.legSweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead sole sweep through the foot-strike template with its row preset; the compiler solves the low arc, support and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.legSweep.params sweep lead preset onto the authored params and forwards to playFootStrike, computing no sweep path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.legSweep: Composes the lead sole sweep through the foot-strike template with its row preset; the compiler solves the low arc, support and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `legSweep`) exercises `AutoMovieMotionHumanStrike.legSweep` directly and asserts that strike row legSweep prepares its named blow and reports the hit events.
