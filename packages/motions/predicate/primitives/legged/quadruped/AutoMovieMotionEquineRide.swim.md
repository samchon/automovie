# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Put the authored fore and hind joint cycles on opposite diagonal phases.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.swim` maps `fore` and `hind` four-joint angle tuples via `stroke` onto diagonal phases `0` and `0.5` with `turns: { neck: [-neck, 0, 0] }`, leaving buoyancy immersion and cyclic joint integration to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride swim compiles the diagonal stroke figure` in `AutoMovieMotionEquineRide.test.ts` attaches `swim` with Santosuosso fore/hind angle cycles (`water: 1, immersion: 0.4, neck: 20, cycle: 1.2`) and verifies positive compiled duration.
