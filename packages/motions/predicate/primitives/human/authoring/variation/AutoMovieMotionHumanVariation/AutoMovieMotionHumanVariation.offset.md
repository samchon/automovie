# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the scattered frame target { type: "scattered", of, scatter: { type: "deviation", ...props } }; the Motion compiler's frame service draws the miss when it places the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.offset wraps the aimed target and the deviation's props; it draws no offset and checks no bound.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.offset makes each performance miss its place by a little. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("offset declares a miss the compiler places within its bound, none at zero deviation, refusing a negative deviation or bound") asserts the declaration and places it with AutoMovieMotionHumanFrame.prepareAt: a 0.05 m deviation lands within its 0.03 m bound at the same place for the same seed, a zero deviation lands on the aimed place, and a negative deviation or bound is refused with a path ending in deviation or bound.
