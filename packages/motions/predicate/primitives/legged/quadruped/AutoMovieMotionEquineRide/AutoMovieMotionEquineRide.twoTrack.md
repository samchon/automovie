# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

Motion primitive for a leg-yield or half-pass window. It declares a `facing` figure whose heading is the authored angle, signed by the side travelled to.

The heading comes from `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`, with left negative. The crossing hoof tracks remain unresolved. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
