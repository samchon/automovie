# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

Motion primitive for a limp. It reads the degree's head and pelvis asymmetry, keeps the head's for a fore limb or a subtle nod and the pelvis's for a hind, and states the withers ratio.

It reads `packages/motions/src/internal/equine-posture/EQUINE_LAMENESS.ts#EQUINE_LAMENESS`; the choice is which authored numbers the limb takes. It calls nothing. The gait has no computed relief for the limb. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands the movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `lameness` today.
