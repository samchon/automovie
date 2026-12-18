# src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

Motion primitive for a capsule prop striking a pinned patch. It declares a `rigid` movement with the prop as one body starting at the patch's cue with its authored placement, velocity and optional spin, and the patch beside it.

It calls nothing. The cloth and capsule never exchange forces. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements.
