# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Without a context it returns an `operation` phase length for a trace; with a context it returns the Motion compiler's duration or refusal from `src/internal/motion-compiler/timing/timeHumanTrace.ts#timeHumanTrace`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The immediate branch emits `{ type: "operation", operation }`; the context branch delegates to the compiler's `timeHumanTrace` service, which computes the path time from the declared path and pace, and only unwraps `timing.value.seconds`. No timing calculation lives in the primitive; the compiler service owns it.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanTrace.length` keeps its promise: Motion primitive. Without a context it returns an `operation` phase length for a trace; with a context it returns the Motion compiler's duration or refusal from `src/internal/motion-compiler/timing/timeHumanTrace.ts#timeHumanTrace`. The SDK test coverage in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` (A held tool, A longer path takes longer, and a pace that is not positive is refused by speed) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
