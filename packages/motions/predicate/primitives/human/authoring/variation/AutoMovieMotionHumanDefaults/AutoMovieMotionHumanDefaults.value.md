# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Primitive `AutoMovieMotionHumanDefaults.value` returns the `{ type: "default", props }` query requesting a named measured default quantity and its provenance for the active performer during compiler preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps its caller-supplied `IAutoMovieMotionHumanDefault.IValue` record in `{ type: "default", props }` without reading default tables, scaling by load mass, or resolving performer-specific values locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"value, number and override declare default queries, scalar lengths and cited overrides"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts` imports `AutoMovieMotionHumanDefaults` from `@automovie/motions`, checks `value({ key: "cut.smooth" })` and `value({ key: "grip.load", load: 12 })` alongside `number` and cited `override`, compiles the human action through `AutoMovieCompiler.motion.program`, and confirms `motion.prepare` refuses an unmeasured default service with a `service` finding.
