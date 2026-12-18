# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

Motion primitive for lying down with an optional roll. It declares chest keys over the hold, with a side posture at its middle when a side is given.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The `leggedPose` keys have no service to fold the legs, settle or roll.
