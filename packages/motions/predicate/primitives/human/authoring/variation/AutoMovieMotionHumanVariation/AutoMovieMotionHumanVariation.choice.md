# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityChoice declaration { type: "choice", ...props } or draws one weighted option through src/internal/motion-compiler/variation/varyChoice.ts#varyChoice for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.choice either emits the literal choice declaration or delegates to the Motion compiler's varyChoice service; option validation and seeded weighted selection happen only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.choice declares: Returns an IAutoMovieMotionHumanQuantityChoice declaration { type: "choice", ...props } or draws one weighted option through src/internal/motion-compiler/variation/varyChoice.ts#varyChoice for the occurrence. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
