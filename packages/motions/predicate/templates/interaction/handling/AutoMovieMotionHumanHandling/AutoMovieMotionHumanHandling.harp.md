# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The passage names an open-string instrument and leaves physical fingering to kinematics.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.harp binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `"handling harp declares the authored passage on the harp"` in `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` checks that `AutoMovieMotionHumanHandling.harp` emits a `voice` operand targeting `{ type: "strings", prop: "harp" }` and compiles through `AutoMovieCompiler.motion.program`. Staged harp string-pluck playback and contact measurement are not covered by this unit test.
