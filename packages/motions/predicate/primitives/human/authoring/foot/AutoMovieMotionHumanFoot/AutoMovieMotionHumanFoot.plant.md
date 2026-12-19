# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `IAutoMovieMotionHumanPartFootPlant` with the `footPlant` tag, passing the caller's foot, surface, bearing point, window, turns and press through unchanged, and delegates every placement and contact outcome to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal `{ type: "footPlant", props }` declaration from its arguments and calls no helper; the exposed `BEARING` constant reads the cited `HUMAN_FOOT_BEARING` data, so no calculation lies on the primitive's call path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.plant declares: It returns an `IAutoMovieMotionHumanPartFootPlant` with the `footPlant` tag, passing the caller's foot, surface, bearing point, window, turns and press through unchanged, and delegates every placement and contact outcome to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
