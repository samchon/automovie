# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesRanged declaration { type: "range", ...props } or settles the quantity at the occurrence through src/internal/motion-compiler/variation/varyQuantity.ts#varyQuantity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.quantity either emits the literal ranged quantity or calls the Motion compiler's varyQuantity service; skill interpolation and seeded scatter belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.quantity declares: Returns an IAutoMovieMotionHumanPhasesRanged declaration { type: "range", ...props } or settles the quantity at the occurrence through src/internal/motion-compiler/variation/varyQuantity.ts#varyQuantity. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
