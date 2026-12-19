# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearKnee.params leg rear preset onto the authored params and forwards to playKnee, deriving no knee motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearKnee: Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `rearKnee`) exercises `AutoMovieMotionHumanStrike.rearKnee` directly and asserts that strike row rearKnee prepares its named blow and reports the hit events.
