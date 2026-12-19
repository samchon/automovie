# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.docked

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a standing condition tying the elevator car and doors at one landing to authored values over a window; the compiler verifies the stand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Collects the selected landing value and matching door open values into a link map with the two instants, without simulating the elevator.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCondition.docked` keeps its promise: Returns a standing condition tying the elevator car and doors at one landing to authored values over a window; the compiler verifies the stand. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
