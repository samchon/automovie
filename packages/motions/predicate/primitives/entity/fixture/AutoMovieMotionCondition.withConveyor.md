# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a walking-support condition naming the conveyor entity's band link and the walker's windows; the compiler checks the walk against it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal link support record from the conveyor entity id and band with the remaining props unchanged, computing no belt speed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCondition.withConveyor` keeps its promise: Returns a walking-support condition naming the conveyor entity's band link and the walker's windows; the compiler checks the walk against it. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
