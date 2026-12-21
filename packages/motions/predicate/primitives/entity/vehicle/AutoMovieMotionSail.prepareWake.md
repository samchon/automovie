# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring a hull-relative wake behind a boat at constant speed; the compiler evaluates the wake surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored wake settings directly as a literal displacement object, with no wave pattern computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing public SDK test `"the bow crest and aft trough travel at hull speed"` in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.test.ts` exercises `AutoMovieMotionSail.prepareWake`, verifying the bow crest and aft trough translate behind the moving hull at hull speed.
