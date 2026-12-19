# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearHook.params preset onto the authored params and forwards to playPunch, without computing the hook path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearHook: Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `rearHook`) exercises `AutoMovieMotionHumanStrike.rearHook` directly and asserts that strike row rearHook prepares its named blow and reports the hit events.
