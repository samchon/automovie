# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.switchKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead shin switch round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and pivot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.switchKick.params round lead preset over the authored params and forwards to playKick, deriving no kick motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.switchKick: Composes the lead shin switch round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and pivot. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `switchKick`) exercises `AutoMovieMotionHumanStrike.switchKick` directly and asserts that strike row switchKick prepares its named blow and reports the hit events.
