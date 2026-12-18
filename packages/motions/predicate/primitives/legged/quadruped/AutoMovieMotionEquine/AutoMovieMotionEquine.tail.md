# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

Motion primitive for the tail raised, clamped or swishing. It holds an authored tail pitch, or for a swish declares a 30 degree, once-a-second sideways shake over the hold window.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The shake window restates the hold. No `leggedPose` service animates the tail.
