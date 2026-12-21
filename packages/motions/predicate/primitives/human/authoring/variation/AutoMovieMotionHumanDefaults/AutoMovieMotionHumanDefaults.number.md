# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.number

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the `IAutoMovieMotionHumanPhasesDefault` declaration `{ type: "default", ...props }`; the Motion compiler reads the default, the occurrence's override first, where an operation takes a number or a phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.number spreads the key and load under the default tag; it reads no entry, scales nothing and applies no override.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"value, number and override declare default queries, scalar lengths and cited overrides"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts` imports `AutoMovieMotionHumanDefaults` from `@automovie/motions`, verifies `number({ key: "cut.smooth" })` emits `{ type: "default", key: "cut.smooth" }`, compiles it as a phase length through `AutoMovieCompiler.motion.program`, and confirms `motion.prepare` refuses an unmeasured default service with a `service` finding.
