# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring a hull-relative wake behind a boat at constant speed; the compiler evaluates the wake surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored wake settings directly as a literal displacement object, with no wave pattern computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSail.prepareWake: Returns a surface movement declaring a hull-relative wake behind a boat at constant speed; the compiler evaluates the wake surface. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.test.ts` ("a prepared wake raises the bow crest behind the moving hull") exercises `AutoMovieMotionSail.prepareWake` directly and asserts that a prepared wake raises the bow crest behind the moving hull.
