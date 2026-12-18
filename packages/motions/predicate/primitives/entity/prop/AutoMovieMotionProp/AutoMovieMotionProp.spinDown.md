# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

Motion primitive for a coin or disc spinning down on its rim. It declares a `disc` body released at its authored contact point with an identity attitude, over the surface.

It calls nothing. The compiler produces no wobble, rise or flat rest. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses this `rigid` movement.
