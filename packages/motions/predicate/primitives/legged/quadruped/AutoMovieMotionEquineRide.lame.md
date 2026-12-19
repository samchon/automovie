# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns legged lameness parameters naming the limb and authored head and pelvis motion with the cited withers counter-motion; the compiler animates the limp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects cited EQUINE_LAMENESS values by degree and whether the limb is fore, sets head, pelvis and withers -0.55 fields literally, without synthesizing gait.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.lame` keeps its promise: Returns legged lameness parameters naming the limb and authored head and pelvis motion with the cited withers counter-motion; the compiler animates the limp. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
