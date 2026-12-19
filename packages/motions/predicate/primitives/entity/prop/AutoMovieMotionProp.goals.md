# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the flight movement with an added crossing watch over the named ball and goal mouth; the compiler reports whether it enters.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Appends a literal crossing watch record for the authored ball and goal, performing no goal-line test.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.goals` keeps its promise: Returns the flight movement with an added crossing watch over the named ball and goal mouth; the compiler reports whether it enters. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
