# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration bringing the muzzle to an authored world point for sniffing or contact; the compiler fits the neck and head.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand keys holding a world-frame muzzle reach to the given point and delegates to declareEquineAct, without solving the reach.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineFace.muzzle: Returns a keyed stand declaration bringing the muzzle to an authored world point for sniffing or contact; the compiler fits the neck and head. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine face %s compiles its authored expression", row `muzzle`) exercises `AutoMovieMotionEquineFace.muzzle` directly and asserts that equine face muzzle compiles its authored expression.
