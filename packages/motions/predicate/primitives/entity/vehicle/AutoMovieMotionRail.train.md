# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a group movement declaring coupled spacing for a train along the authored track path and run; the compiler places each car.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal coupled group record from the path, run and member car list without measuring track arc lengths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRail.train: Returns a group movement declaring coupled spacing for a train along the authored track path and run; the compiler places each car. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.test.ts` ("a train keeps its cars coupled along the track in head-to-tail order") exercises `AutoMovieMotionRail.train` directly and asserts that a train keeps its cars coupled along the track in head-to-tail order.
