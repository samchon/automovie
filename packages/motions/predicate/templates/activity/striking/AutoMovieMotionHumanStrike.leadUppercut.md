# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadUppercut.params preset onto the authored params and forwards to playPunch, computing no uppercut motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.leadUppercut: Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `leadUppercut`) exercises `AutoMovieMotionHumanStrike.leadUppercut` directly and asserts that strike row leadUppercut prepares its named blow and reports the hit events.
