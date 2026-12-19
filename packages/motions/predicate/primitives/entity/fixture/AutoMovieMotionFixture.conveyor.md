# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a conveyor and declaring its band travel with rated speeds; the compiler runs the conveyor and handrails.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects the cited CONVEYOR_RATINGS entry for the authored kind and copies the remaining loop fields, without computing belt motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.conveyor` keeps its promise: Returns an entity movement placing a conveyor and declaring its band travel with rated speeds; the compiler runs the conveyor and handrails. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
