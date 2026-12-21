# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Apply the reported forelimb fold and trunk rate to a leap with authored gathering and landing windows.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.jump` returns a `leap` literal with cited St George carpal fold `(128.3 + 130.7) / 2` on both fore cannons, hind shortening `0.4 / 1.553` and Clayton pitch rate `110.38`; takeoff, flight parabola and landing are solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride jump compiles a leap over the authored obstacle` in `AutoMovieMotionEquineRide.test.ts` attaches `jump` (`distance: 3, height: 0.8, spread: 1`) to a walking horse and verifies positive compiled duration.
