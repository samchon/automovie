# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.clear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a finished-film clearance condition requiring passing bodies to stay apart by their margins; the compiler checks separation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal clear condition token from the authored props, without measuring body distance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCondition.clear: Returns a finished-film clearance condition requiring passing bodies to stay apart by their margins; the compiler checks separation. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` ("clear keeps the movers, fixed bodies and margins for every passing pair") exercises `AutoMovieMotionCondition.clear` directly and asserts that clear keeps the movers, fixed bodies and margins for every passing pair.
