# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence ../../../../../src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

Motion primitive for a round shot leaving a gun. The diameter goes to `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure` for the radius. It names the launch from the gun's muzzle at its `fire` cue with the authored speed, and one level ground plane at the authored height with its friction and restitution.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound`, a declaration builder returning a `rigid` movement, which reads the solid-sphere ratio `packages/motions/src/internal/cannon-ballistics/SOLID_SPHERE_GYRATION.ts#SOLID_SPHERE_GYRATION`. The radius passed to it is half the authored `calibre`, the same dimension of the same shot restated in the shape's unit.

The flight, bounces and rolling belong to the Motion compiler. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements`, its movement service, has no case for a `rigid` movement yet and refuses it, so nothing computes this flight today.
