# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand hook through the punch template with its authored row preset; the compiler solves the bent-arm swing and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadHook.params preset onto the authored params and calls playPunch, deriving no hook path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.leadHook: Composes the lead-hand hook through the punch template with its authored row preset; the compiler solves the bent-arm swing and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `leadHook`) exercises `AutoMovieMotionHumanStrike.leadHook` directly and asserts that strike row leadHook prepares its named blow and reports the hit events.
