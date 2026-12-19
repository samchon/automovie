# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a facing figure summary naming the inside hind hoof as pivot for a turn about the haunches; the compiler solves the pirouette.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal facing record with pivot sideHind from the requested side and copies the authored window, deriving no turning path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.pirouette: Returns a facing figure summary naming the inside hind hoof as pivot for a turn about the haunches; the compiler solves the pirouette. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride pirouette compiles its pivot figure on the gait") exercises `AutoMovieMotionEquineRide.pirouette` directly and asserts that equine ride pirouette compiles its pivot figure on the gait.
