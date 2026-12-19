# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.chainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead vertical chain punch through the punch template with its row preset; the compiler solves the alternating chain strike rhythm and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.chainPunch.params vertical-fist lead preset onto the authored params and forwards to playPunch, without computing the chain path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.chainPunch: Composes the lead vertical chain punch through the punch template with its row preset; the compiler solves the alternating chain strike rhythm and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `chainPunch`) exercises `AutoMovieMotionHumanStrike.chainPunch` directly and asserts that strike row chainPunch prepares its named blow and reports the hit events.
