# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

Motion primitive for kneeling on both carpi. It holds the named `kneel` posture across the authored hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The compiler refuses `leggedPose` before fitting the kneel to the rig.
