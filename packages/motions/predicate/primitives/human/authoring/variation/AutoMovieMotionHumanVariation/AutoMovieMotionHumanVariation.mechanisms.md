# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.mechanisms

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a copy of the action data src/internal/seeded-variation/HUMAN_VARIATION_MECHANISMS.ts#HUMAN_VARIATION_MECHANISMS, the generic skill ranges the Motion compiler's variation service reads when a discipline omits one.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.mechanisms returns structuredClone of the stored ranges; it reads no skill and settles nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.mechanisms lists the generic mechanism ranges with their sources. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("mechanisms returns an isolated copy of every generic mechanism range and reaction band") asserts two calls return equal but distinct objects, every mechanism from submovements to coupling carries a derived, cited or provisional source, every sense's reaction band is positive for novice and elite, and changing one copy's submovements leaves the next call unchanged.
