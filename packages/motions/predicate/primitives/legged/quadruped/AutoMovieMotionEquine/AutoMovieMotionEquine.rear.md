# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

Motion primitive for a horse rearing. It holds a `rear` posture of the authored pitch after a 0.06 m gathering shift, ending square.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`, a declaration builder that lays the keys on the authored entry, hold and exit seconds. Balance on the hind hooves remains unsolved. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose` movements.
