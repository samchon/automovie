# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns legged lameness parameters naming the limb and authored head and pelvis motion with the cited withers counter-motion; the compiler animates the limp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects cited EQUINE_LAMENESS values by degree and whether the limb is fore, sets head, pelvis and withers -0.55 fields literally, without synthesizing gait.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.lame: Returns legged lameness parameters naming the limb and authored head and pelvis motion with the cited withers counter-motion; the compiler animates the limp. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride lame compiles a lame movement that differs from a sound walk") exercises `AutoMovieMotionEquineRide.lame` directly and asserts that equine ride lame compiles a lame movement that differs from a sound walk.
