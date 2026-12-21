# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes half the authored diameter as radius and forwards the supplied inertia ratio, launch site, cue and surface to the projectile primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing public SDK test `"shot leaves the muzzle at its speed as the gun fires, a faster shot farther, and bounds over the ground without passing below it"` in `packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.test.ts` exercises `AutoMovieMotionCannon.shot`, verifying muzzle launch speed scaling, range, and ground-plane bounce without penetration.
