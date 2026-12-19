# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityChoice declaration { type: "choice", ...props }; the Motion compiler's variation service draws one weighted option per occurrence and key.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.choice spreads the caller's key, options and source under the choice tag; it weighs and draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.choice picks one of weighted options. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("choice declares weighted options of which the compiler draws one per seed") compiles options 1 (weight 1) and 3 (weight 2) as a phase length under sixteen seeds and asserts every length is 1 or 3 s and both occur, and that a single option of 7 settles to 7 s.
