# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a shaft body launched point first that sticks in its first target or ground plane; the compiler integrates the flight and impact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies launch fields into the shaft body and appends a literal ground plane when a floor height is given, with no trajectory evaluation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProjectile.stick` keeps its promise: Returns a rigid movement declaring a shaft body launched point first that sticks in its first target or ground plane; the compiler integrates the flight and impact. The SDK test coverage in `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.test.ts` (a shot shaft sticks in the ground and stays) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
