# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityBetween declaration { type: "between", ...props } or draws the occurrence value between authored bounds through src/internal/motion-compiler/variation/varyBetween.ts#varyBetween.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.between constructs the literal between declaration or calls the Motion compiler's varyBetween service; bound validation and seeded draws stay in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.between declares: Returns an IAutoMovieMotionHumanQuantityBetween declaration { type: "between", ...props } or draws the occurrence value between authored bounds through src/internal/motion-compiler/variation/varyBetween.ts#varyBetween. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
