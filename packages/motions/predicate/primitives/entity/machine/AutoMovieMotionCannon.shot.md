# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.shot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes calibre divided by two as the literal radius and fills default muzzle, fire cue and ground values before delegating to Projectile.bound; no trajectory is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCannon.shot: Returns a rigid movement declaring a round shot launched from the gun muzzle over a level ground plane; the compiler integrates ballistic flight and impacts. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.test.ts` ("cannon shot declares flight from the gun muzzle over level ground") exercises `AutoMovieMotionCannon.shot` directly and asserts that cannon shot declares flight from the gun muzzle over level ground.
