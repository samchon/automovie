# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a finished-film facing condition tie between an actor and target over an interval; the compiler judges whether the body faces it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored props into a literal facing condition record and reads no body or target pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCondition.facing` keeps its promise: Returns a finished-film facing condition tie between an actor and target over an interval; the compiler judges whether the body faces it. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
