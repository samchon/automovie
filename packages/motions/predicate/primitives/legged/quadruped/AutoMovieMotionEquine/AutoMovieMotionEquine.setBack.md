# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

Motion primitive for setting back against a rope. It holds a stopped stand at the authored pitch between entry and exit.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The weight on the hocks remains unresolved. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose` movements.
