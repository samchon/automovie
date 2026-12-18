# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

Motion primitive for lying down, optionally rolling, and rising. It declares `leggedPose` keys that stop at stand, chest rest, the rolled posture and stand again, at the authored seconds.

It calls nothing. Posture keys supply no joint interpolation. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose`.
