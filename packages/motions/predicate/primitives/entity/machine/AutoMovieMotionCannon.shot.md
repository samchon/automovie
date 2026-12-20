# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes half the authored diameter as radius and forwards the supplied inertia ratio, launch site, cue and surface to the projectile primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCannon.shot: Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.test.ts` ("cannon shot declares flight from the gun muzzle over level ground") exercises `AutoMovieMotionCannon.shot` directly and asserts that cannon shot declares flight from the gun muzzle over level ground.
