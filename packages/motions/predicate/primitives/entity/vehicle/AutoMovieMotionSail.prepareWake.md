# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring a hull-relative wake behind a boat at constant speed; the compiler evaluates the wake surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored wake settings directly as a literal displacement object, with no wave pattern computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSail.prepareWake` keeps its promise: Returns a surface movement declaring a hull-relative wake behind a boat at constant speed; the compiler evaluates the wake surface. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
