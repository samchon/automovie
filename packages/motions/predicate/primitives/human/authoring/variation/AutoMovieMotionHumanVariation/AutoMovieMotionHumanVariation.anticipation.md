# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.anticipation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanQuantityAnticipation declaration { type: "anticipation", ...props } or settles the lead through src/internal/motion-compiler/variation/varyAnticipation.ts#varyAnticipation for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.anticipation emits the authored declaration or delegates the prepared value to the Motion compiler's varyAnticipation service; the lead is not computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.anticipation returns an anticipation quantity declaration or settles its posture lead and gaze dwell at the occurrence's skill. The public SDK test 'reads anticipation posture and gaze at skill, including a discipline override and declared selection' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies the posture and quiet-eye values at each skill plus discipline override selection.
