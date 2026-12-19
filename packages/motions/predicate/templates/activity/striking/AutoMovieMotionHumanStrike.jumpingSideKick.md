# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.jumpingSideKick.params side lead jump preset onto the authored params and forwards to playFootStrike, computing no flight arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.jumpingSideKick: Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `jumpingSideKick`) exercises `AutoMovieMotionHumanStrike.jumpingSideKick` directly and asserts that strike row jumpingSideKick prepares its named blow and reports the hit events.
