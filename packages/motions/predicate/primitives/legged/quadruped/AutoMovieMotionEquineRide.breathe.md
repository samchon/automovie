# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns legged breath parameters naming ribcage and nostrils with rest, gait-coupled and flare rates and depths; the compiler drives breathing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal cited rates 12 and 90, depths 0.004 and 0.012, widen 0.6, gait list, leftFore effector and optional efforts list, without computing ribcage motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.breathe: Returns legged breath parameters naming ribcage and nostrils with rest, gait-coupled and flare rates and depths; the compiler drives breathing. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride breathe compiles breathing that changes the horse") exercises `AutoMovieMotionEquineRide.breathe` directly and asserts that equine ride breathe compiles breathing that changes the horse.
