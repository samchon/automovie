# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a walking-support condition naming the conveyor entity's band link and the walker's windows; the compiler checks the walk against it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal link support record from the conveyor entity id and band with the remaining props unchanged, computing no belt speed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCondition.withConveyor: Returns a walking-support condition naming the conveyor entity's band link and the walker's windows; the compiler checks the walk against it. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` ("withConveyor binds the walker to the conveyor") exercises `AutoMovieMotionCondition.withConveyor` directly and asserts that withConveyor binds the walker to the conveyor.
