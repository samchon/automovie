# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged movement trajectory following the mare at the authored side offset; the compiler keeps the foal beside the leader.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal beside trajectory whose offset x is signed from side and whose z is the authored back value, with no formation solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.follow: Returns a legged movement trajectory following the mare at the authored side offset; the compiler keeps the foal beside the leader. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride follow keeps a foal beside its mare") exercises `AutoMovieMotionEquineRide.follow` directly and asserts that equine ride follow keeps a foal beside its mare.
