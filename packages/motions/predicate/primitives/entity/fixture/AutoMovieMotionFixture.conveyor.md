# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a conveyor and declaring its band travel with rated speeds; the compiler runs the conveyor and handrails.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects the cited CONVEYOR_RATINGS entry for the authored kind and copies the remaining loop fields, without computing belt motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFixture.conveyor: Returns an entity movement placing a conveyor and declaring its band travel with rated speeds; the compiler runs the conveyor and handrails. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` ("a conveyor runs its band at the authored speed and direction") exercises `AutoMovieMotionFixture.conveyor` directly and asserts that a conveyor runs its band at the authored speed and direction.
