# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand uppercut through the punch template with its authored row preset; the compiler solves the rear rising strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearUppercut.params preset over the authored params and calls playPunch, deriving no uppercut path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearUppercut: Composes the rear-hand uppercut through the punch template with its authored row preset; the compiler solves the rear rising strike and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `rearUppercut`) exercises `AutoMovieMotionHumanStrike.rearUppercut` directly and asserts that strike row rearUppercut prepares its named blow and reports the hit events.
