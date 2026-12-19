# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playKnee, which writes literal kick-delivery share phases, lean angle ten, telegraph and target outcome descriptors without computing the knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.knee: Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `knee`) exercises `AutoMovieMotionHumanStrike.knee` directly and asserts that strike row knee prepares its named blow and reports the hit events.
