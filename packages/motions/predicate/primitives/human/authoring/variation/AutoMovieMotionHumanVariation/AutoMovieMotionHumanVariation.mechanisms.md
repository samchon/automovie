# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.mechanisms

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the generic skill mechanisms and reaction ranges by structuredClone of src/internal/seeded-variation/HUMAN_VARIATION_MECHANISMS.ts#HUMAN_VARIATION_MECHANISMS.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.mechanisms clones the authored mechanism table only; the ranges and sources remain data for the compiler and no value is settled here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.mechanisms returns fresh copies of the generic skill mechanism ranges and reaction bands. The public SDK test 'returns isolated copies of every generic mechanism range and reaction band' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies every mechanism key, unit, source and axis metadata, every reaction sense band, and that mutating one copy leaves the next call unchanged.
