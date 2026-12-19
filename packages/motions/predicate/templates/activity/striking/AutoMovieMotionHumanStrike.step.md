# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes guarded stepping, turning or lead change with shuffle phases, guard holds and free-hand custody; the compiler solves the footfalls and guard.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playStep, which splits authored turn by count, writes literal phase shares and count loops, and declares free-hand guard holds without computing geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.step` keeps its promise: Composes guarded stepping, turning or lead change with shuffle phases, guard holds and free-hand custody; the compiler solves the footfalls and guard. The SDK test coverage in `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` (The stage fight) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
