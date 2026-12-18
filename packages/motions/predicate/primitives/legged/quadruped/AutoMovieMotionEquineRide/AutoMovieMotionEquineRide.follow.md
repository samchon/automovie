# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

Motion primitive for a foal at heel. It declares a `legged` movement kept `beside` the mare at the authored distance out, signed by side, and back.

The side and rear displacements use the signed axis in `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`. The foal's signed offsets name a place beside the mare. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which calls `src/internal/motion-compiler/movement/planLeggedFormation.ts#planLeggedFormation` to translate a direct straight level route. It rejects a local offset on a bend or slope.
