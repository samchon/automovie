# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

Motion primitive for hopping in a fore hobble. Each hop lands the fores together with a 6 degree trunk pitch, then each hind, at the authored hop length counted by hop.

The places are the act's own stride repeated. It calls `packages/motions/src/internal/equine-posture/declareEquineSteps.ts#declareEquineSteps`, a declaration builder using `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS` for the planted limbs. It raises the swinging hooves by 0.08 m and divides the entry duration among steps. No `leggedPose` service fits the hops.
