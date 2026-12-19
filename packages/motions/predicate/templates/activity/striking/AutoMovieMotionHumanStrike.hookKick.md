# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead hooked heel sweep through the foot-strike template with its row preset; the compiler solves the arc and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.hookKick.params hook lead preset over the authored params and forwards to playFootStrike, without computing the arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.hookKick: Composes the lead hooked heel sweep through the foot-strike template with its row preset; the compiler solves the arc and support. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `hookKick`) exercises `AutoMovieMotionHumanStrike.hookKick` directly and asserts that strike row hookKick prepares its named blow and reports the hit events.
