# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the `IAutoMovieMotionHumanPartDefaults` operation `{ type: "defaults", props }`; the Motion compiler checks the overrides and applies them to every default the action reads.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.override wraps the caller's overrides under the defaults tag; it checks no citation, kind, sign or repeated key.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"value, number and override declare default queries, scalar lengths and cited overrides"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts` imports `AutoMovieMotionHumanDefaults` from `@automovie/motions`, builds a cited `override` operation alongside `value` and `number`, admits it through `AutoMovieCompiler.motion.program`, and confirms `motion.prepare` refuses an unmeasured default service with a `service` finding. Refusals for blank citations, wrong kinds, negative signs, and repeated keys are not exercised by this unit test.
