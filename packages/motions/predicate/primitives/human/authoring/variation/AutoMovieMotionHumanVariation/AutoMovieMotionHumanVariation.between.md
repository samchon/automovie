# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityBetween declaration { type: "between", ...props }; the Motion compiler's variation service draws it once per occurrence and key.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.between spreads the caller's key, bounds and source under the between tag; it draws nothing and checks no bound.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.between draws a quantity evenly between two bounds. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("between declares bounds the compiler draws evenly within per seed, and an inverted pair is refused") compiles a 1.5 to 2.1 s phase under twelve seeds and asserts every length lies within the bounds, repeats for the same seed and takes more than one value across seeds; equal bounds of 1.25 give exactly 1.25 s; and bounds 2 to 1 are refused as a parameter finding whose path ends in maximum.
