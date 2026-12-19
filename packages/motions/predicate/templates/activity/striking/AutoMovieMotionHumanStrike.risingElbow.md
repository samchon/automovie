# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.risingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear rising elbow strike through the close-strike template with its row preset; the compiler solves the upward elbow path and trunk turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.risingElbow.params risingElbow rear preset onto the authored params and forwards to playCloseStrike, computing no elbow path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.risingElbow: Composes the rear rising elbow strike through the close-strike template with its row preset; the compiler solves the upward elbow path and trunk turn. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `risingElbow`) exercises `AutoMovieMotionHumanStrike.risingElbow` directly and asserts that strike row risingElbow prepares its named blow and reports the hit events.
