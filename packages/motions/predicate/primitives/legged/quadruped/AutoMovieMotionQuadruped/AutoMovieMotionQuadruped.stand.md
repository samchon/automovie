# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

Motion primitive for rising from a sit. It reverses the sit's two keys, reusing the authored seated turns for the first.

It calls no function. The rise has no prepared motion. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses this movement type.
