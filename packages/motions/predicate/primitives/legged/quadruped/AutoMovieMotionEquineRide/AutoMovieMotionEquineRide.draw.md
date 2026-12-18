# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

Motion primitive for leaning into a load. It adds the measured bearing table and the head-and-neck links to the authored pull.

It reads `packages/motions/src/internal/equine-posture/EQUINE_BEARING.ts#EQUINE_BEARING`, one pony's measurements expressed as shares of its weight, and calls nothing. No service interpolates the lean under load. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands the carrying movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `pull` today.
