# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.horizontalElbow.params horizontalElbow rear preset onto the authored params and forwards to playCloseStrike, without computing elbow motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.horizontalElbow: Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `horizontalElbow`) exercises `AutoMovieMotionHumanStrike.horizontalElbow` directly and asserts that strike row horizontalElbow prepares its named blow and reports the hit events.
