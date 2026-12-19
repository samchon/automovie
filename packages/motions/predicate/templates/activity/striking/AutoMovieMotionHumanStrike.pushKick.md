# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.pushKick.params push lead preset onto the authored params and forwards to playKick, computing no kick trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.pushKick: Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `pushKick`) exercises `AutoMovieMotionHumanStrike.pushKick` directly and asserts that strike row pushKick prepares its named blow and reports the hit events.
