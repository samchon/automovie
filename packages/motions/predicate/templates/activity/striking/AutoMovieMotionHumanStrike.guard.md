# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the fighting stance footwork, glove guard hold and fist shapes with rear and lead phases; the compiler solves the stance and guard.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGuard, which writes literal rear and lead 0.3 phases, default duration one and stance-to-lead mapping, without fitting the stance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.guard` keeps its promise: Composes the fighting stance footwork, glove guard hold and fist shapes with rear and lead phases; the compiler solves the stance and guard. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
