# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a shaft body launched point first that sticks in its first target or ground plane; the compiler integrates the flight and impact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies launch fields into the shaft body and appends a literal ground plane when a floor height is given, with no trajectory evaluation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProjectile.stick: Returns a rigid movement declaring a shaft body launched point first that sticks in its first target or ground plane; the compiler integrates the flight and impact. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.test.ts` ("a shot shaft sticks in the ground and stays") exercises `AutoMovieMotionProjectile.stick` directly and asserts that a shot shaft sticks in the ground and stays.
