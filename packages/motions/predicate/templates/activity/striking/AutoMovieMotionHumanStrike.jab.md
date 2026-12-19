# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand straight jab through the punch template with the authored row preset; the compiler solves the arm strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.jab.params preset over the authored params and forwards to playPunch, adding no strike trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.jab: Composes the lead-hand straight jab through the punch template with the authored row preset; the compiler solves the arm strike and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `jab`) exercises `AutoMovieMotionHumanStrike.jab` directly and asserts that strike row jab prepares its named blow and reports the hit events.
