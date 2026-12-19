# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.anticipation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityAnticipation declaration { type: "anticipation", ...props } or settles the lead through src/internal/motion-compiler/variation/varyAnticipation.ts#varyAnticipation for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.anticipation emits the authored declaration or delegates the prepared value to the Motion compiler's varyAnticipation service; the lead is not computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.anticipation declares: Returns an IAutoMovieMotionHumanQuantityAnticipation declaration { type: "anticipation", ...props } or settles the lead through src/internal/motion-compiler/variation/varyAnticipation.ts#varyAnticipation for the occurrence's skill. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
