# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.roundKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear shin round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and support pivot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.roundKick.params round preset over the authored params and forwards to playKick, without computing the kick path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.roundKick: Composes the rear shin round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and support pivot. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `roundKick`) exercises `AutoMovieMotionHumanStrike.roundKick` directly and asserts that strike row roundKick prepares its named blow and reports the hit events.
