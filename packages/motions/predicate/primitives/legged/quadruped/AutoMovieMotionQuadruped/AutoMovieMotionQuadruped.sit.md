# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

Motion primitive for sitting down from a square stand. It declares two keys, `stand` at the start and `sit` with the authored turns at the end.

It calls nothing. The compiler cannot fit the haunches to the planted feet. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose` movements.
