# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

Motion primitive for swimming. It declares a `swim` figure with each limb's stroke, diagonal pairs half a cycle apart, and the authored neck raise. Its negative pitch is resolved by `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`.

Its nested `stroke` pairs the measured joint angles of `packages/motions/src/internal/equine-posture/EQUINE_STROKES.ts#EQUINE_STROKES` with the links of `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS`; it interpolates nothing. No service resolves the strokes or buoyancy. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
