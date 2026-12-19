# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the scattered frame target { type: "scattered", of, scatter: { type: "region", ...props } }; the Motion compiler's frame service draws where the strike lands when it places the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.strike wraps the region's target and the draw's props; it draws no offset and reads no manner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.strike lands a strike within a body region. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("strike declares a region aim the compiler places within its radius, at the centre without manner variation") asserts the declaration and places it with AutoMovieMotionHumanFrame.prepareAt: without manner variation, or with a zero radius, it lands on the region's centre; with variation 1 it lands within the 0.2 m radius, at the same place for the same seed and elsewhere for another seed.
