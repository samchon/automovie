# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes calibre divided by two as the literal radius and fills default muzzle, fire cue and ground values before delegating to Projectile.bound; no trajectory is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCannon.shot` keeps its promise: Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts. The firing support is exercised with the staged field gun in `src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` cases `cannon-pull-lanyard` and `cannon-compose-drill`, which check the gun contact and firing order over the cannon primitives.
