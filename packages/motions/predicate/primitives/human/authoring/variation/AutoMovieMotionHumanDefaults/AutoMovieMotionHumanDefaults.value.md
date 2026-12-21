# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Primitive `AutoMovieMotionHumanDefaults.value` returns the `{ type: "default", props }` query requesting a named measured default quantity and its provenance for the active performer during compiler preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps its caller-supplied `IAutoMovieMotionHumanDefault.IValue` record in `{ type: "default", props }` without reading default tables, scaling by load mass, or resolving performer-specific values locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"a default request and a duration reference preserve the same key and load"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.binding.test.ts` verifies that `AutoMovieMotionHumanDefaults.value({ key: "grip.load", load: 2 })` emits `{ type: "default", props }` preserving the requested key and load independently of any resolved performer.
