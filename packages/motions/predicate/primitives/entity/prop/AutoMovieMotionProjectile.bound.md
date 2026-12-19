# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a ball or stone that bounces and rolls on authored planes; the compiler simulates flight, impacts and rolling.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects a literal round shape with the cited SOLID_SPHERE_GYRATION constant when a radius is given or an upright shape otherwise, forwarding launch fields and planes.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProjectile.bound` keeps its promise: Returns a rigid movement declaring a ball or stone that bounces and rolls on authored planes; the compiler simulates flight, impacts and rolling. The SDK test coverage in `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.test.ts` (a launched ball bounces and rolls without sinking into the floor) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
