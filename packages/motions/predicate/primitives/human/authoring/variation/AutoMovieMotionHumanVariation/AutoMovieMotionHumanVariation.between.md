# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityBetween declaration { type: "between", ...props } or draws the occurrence value between authored bounds through src/internal/motion-compiler/variation/varyBetween.ts#varyBetween.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.between constructs the literal between declaration or calls the Motion compiler's varyBetween service; bound validation and seeded draws stay in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.between declares a ranged quantity declaration or draws a seeded value between authored bounds. The public SDK test 'draws a bounded quantity evenly between its bounds and refuses inverted bounds' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies that the settled value lies within its bounds, repeats deterministically with its report use, and refuses inverted bounds.
