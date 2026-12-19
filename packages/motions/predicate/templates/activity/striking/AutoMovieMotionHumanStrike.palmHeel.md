# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.palmHeel.params palmHeel rear preset over the authored params and forwards to playPunch, deriving no strike motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.palmHeel: Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `palmHeel`) exercises `AutoMovieMotionHumanStrike.palmHeel` directly and asserts that strike row palmHeel prepares its named blow and reports the hit events.
