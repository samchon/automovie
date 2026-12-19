# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear backward heel thrust through the foot-strike template with its row preset; the compiler solves the heel path, turn and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.backKick.params back rear preset onto the authored params and forwards to playFootStrike, computing no kick trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.backKick: Composes the rear backward heel thrust through the foot-strike template with its row preset; the compiler solves the heel path, turn and support. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `backKick`) exercises `AutoMovieMotionHumanStrike.backKick` directly and asserts that strike row backKick prepares its named blow and reports the hit events.
