# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

Motion primitive for cutting a cow. It declares a world-frame `beside` trajectory to the cow with the authored offset and delay, turning about the hind hooves with the head leading, and attention on the cow.

It calls nothing. The cow's stops and turns receive no response. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which rejects `attention` before planning the offset.
