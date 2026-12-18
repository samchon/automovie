# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

Motion primitive laying head attention over a gait or posture movement. It returns the given movement with the authored attention windows.

It calls no function. Neither route resolves head or neck turns. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `leggedPose`, and its `legged` service `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement` refuses `attention` today.
