# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `IAutoMovieMotionHumanPartFootPlant` with the `footPlant` tag, passing the caller's foot, surface, bearing point, window, turns and press through unchanged, and delegates every placement and contact outcome to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal `{ type: "footPlant", props }` declaration from its arguments and calls no helper; the exposed `BEARING` constant reads the cited `HUMAN_FOOT_BEARING` data, so no calculation lies on the primitive's call path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.plant declares: It returns an `IAutoMovieMotionHumanPartFootPlant` with the `footPlant` tag, passing the caller's foot, surface, bearing point, window, turns and press through unchanged, and delegates every placement and contact outcome to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts ("AutoMovieMotionHumanFoot declarations", "plant holds the chosen bearing point on its target and refuses an unreachable target") compiles ball and heel plants through AutoMovieMotionHumanFoot.plant, checks the bearing point and contact window, the shared verdicts on a grounded plant, determinism, and the reach refusal of an unreachable target.
