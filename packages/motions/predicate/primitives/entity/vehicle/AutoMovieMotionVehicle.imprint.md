# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring tyre tracks pressed from selected wheel contacts; the compiler imprints the road.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored imprint settings in a literal displacement record, evaluating no road marks.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.imprint: Returns a surface movement declaring tyre tracks pressed from selected wheel contacts; the compiler imprints the road. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("imprint declares tyre tracks from the driving source at each contact") exercises `AutoMovieMotionVehicle.imprint` directly and asserts that imprint declares tyre tracks from the driving source at each contact.
