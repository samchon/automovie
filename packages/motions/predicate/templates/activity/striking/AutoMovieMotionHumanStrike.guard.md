# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the fighting stance footwork, glove guard hold and fist shapes with rear and lead phases; the compiler solves the stance and guard.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGuard, which writes literal rear and lead 0.3 phases, default duration one and stance-to-lead mapping, without fitting the stance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.guard: Composes the fighting stance footwork, glove guard hold and fist shapes with rear and lead phases; the compiler solves the stance and guard. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike guard prepares the authored fighting stance") exercises `AutoMovieMotionHumanStrike.guard` directly and asserts that strike guard prepares the authored fighting stance.
