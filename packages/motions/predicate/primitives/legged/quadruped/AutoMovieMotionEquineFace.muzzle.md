# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration bringing the muzzle to an authored world point for sniffing or contact; the compiler fits the neck and head.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand keys holding a world-frame muzzle reach to the given point and delegates to declareEquineAct, without solving the reach.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineFace.muzzle` keeps its promise: Returns a keyed stand declaration bringing the muzzle to an authored world point for sniffing or contact; the compiler fits the neck and head. The horse face acts share the equine legged-pose path checked by the SDK suites in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts`; no dedicated SDK case yet drives this face act through the public performance.
