# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

Motion primitive for shoulder-in. It states the alignment as a relation: the inside hind hoof steps behind the outside fore, without an angle.

It calls no function. The requested body angle remains unsolved. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands the movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
