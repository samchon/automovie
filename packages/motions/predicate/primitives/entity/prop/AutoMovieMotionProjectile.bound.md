# src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a ball or stone that bounces and rolls on authored planes; the compiler simulates flight, impacts and rolling.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forwards the declared contact shape, inertia, launch and planes together.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProjectile.bound: Returns a rigid movement declaring a ball or stone that bounces and rolls on authored planes; the compiler simulates flight, impacts and rolling. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.test.ts` ("a launched ball bounces and rolls without sinking into the floor") exercises `AutoMovieMotionProjectile.bound` directly and asserts that a launched ball bounces and rolls without sinking into the floor.
