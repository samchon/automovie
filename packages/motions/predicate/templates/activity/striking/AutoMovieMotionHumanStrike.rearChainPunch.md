# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearChainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear vertical chain punch through the punch template with its row preset; the compiler solves the alternating rear-hand strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearChainPunch.params vertical-fist rear preset onto the authored params and forwards to playPunch, computing no punch path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearChainPunch: Composes the rear vertical chain punch through the punch template with its row preset; the compiler solves the alternating rear-hand strike and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `rearChainPunch`) exercises `AutoMovieMotionHumanStrike.rearChainPunch` directly and asserts that strike row rearChainPunch prepares its named blow and reports the hit events.
