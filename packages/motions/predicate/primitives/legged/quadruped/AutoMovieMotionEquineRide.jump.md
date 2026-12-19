# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged leap summary carrying the authored approach and flight data plus folding, shortening and pitch-rate parameters; the compiler solves the obstacle jump.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal gather and landing 0.05 values, the cited carpus mean fold, the factored shortening ratio and pitch rate, and maps carpus links from EQUINE_LIMB_LINKS without integrating flight.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.jump: Returns a legged leap summary carrying the authored approach and flight data plus folding, shortening and pitch-rate parameters; the compiler solves the obstacle jump. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride jump compiles a leap over the authored obstacle") exercises `AutoMovieMotionEquineRide.jump` directly and asserts that equine ride jump compiles a leap over the authored obstacle.
