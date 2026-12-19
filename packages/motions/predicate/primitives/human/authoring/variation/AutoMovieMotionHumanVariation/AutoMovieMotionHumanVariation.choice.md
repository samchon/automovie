# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityChoice declaration { type: "choice", ...props } or draws one weighted option through src/internal/motion-compiler/variation/varyChoice.ts#varyChoice for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.choice either emits the literal choice declaration or delegates to the Motion compiler's varyChoice service; option validation and seeded weighted selection happen only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.choice declares a weighted choice declaration or draws one positive-weight option for an occurrence. The public SDK test 'draws one positive-weight option and refuses empty or nonpositive options' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies selection among weighted options, deterministic replay and refusals for empty and nonpositive weights.
