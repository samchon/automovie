# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.descendingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear descending elbow strike through the close-strike template with its row preset; the compiler solves the downward elbow path and trunk turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.descendingElbow.params descendingElbow rear preset onto the authored params and calls playCloseStrike, without computing the descent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.descendingElbow: Composes the rear descending elbow strike through the close-strike template with its row preset; the compiler solves the downward elbow path and trunk turn. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `descendingElbow`) exercises `AutoMovieMotionHumanStrike.descendingElbow` directly and asserts that strike row descendingElbow prepares its named blow and reports the hit events.
