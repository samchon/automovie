# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.mechanisms

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the generic skill mechanisms and reaction ranges by structuredClone of src/internal/seeded-variation/HUMAN_VARIATION_MECHANISMS.ts#HUMAN_VARIATION_MECHANISMS.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.mechanisms clones the authored mechanism table only; the ranges and sources remain data for the compiler and no value is settled here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.mechanisms declares: Returns fresh copies of the generic skill mechanisms and reaction ranges by structuredClone of src/internal/seeded-variation/HUMAN_VARIATION_MECHANISMS.ts#HUMAN_VARIATION_MECHANISMS. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
