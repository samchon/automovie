# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadKnee.params leg lead preset over the authored params and forwards to playKnee, computing no knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.leadKnee: Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `leadKnee`) exercises `AutoMovieMotionHumanStrike.leadKnee` directly and asserts that strike row leadKnee prepares its named blow and reports the hit events.
