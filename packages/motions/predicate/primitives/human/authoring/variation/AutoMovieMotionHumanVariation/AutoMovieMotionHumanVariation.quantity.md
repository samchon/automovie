# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesRanged declaration { type: "range", ...props } or settles the quantity at the occurrence through src/internal/motion-compiler/variation/varyQuantity.ts#varyQuantity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.quantity either emits the literal ranged quantity or calls the Motion compiler's varyQuantity service; skill interpolation and seeded scatter belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.quantity declares a ranged phase declaration or settles a ranged quantity at the occurrence's skill. The public SDK test 'reads a ranged quantity at each skill, reproducibly and with its report entry' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies skill-dependent values, deterministic replay and the reported range use.
