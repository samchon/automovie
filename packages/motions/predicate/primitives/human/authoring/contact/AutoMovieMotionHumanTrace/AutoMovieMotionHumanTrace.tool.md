# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Without a context it returns the `traceAlong` declaration of a held tool point traced at a pace; with a context it returns the prepared part or refusal from `src/internal/motion-compiler/path/prepareTraceTool.ts#prepareTraceTool`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The immediate branch routes through the local `along` declaration wrapper; the context branch calls the compiler's `prepareTraceTool` service, which opens a pace clock and delegates to `src/internal/trace-placement/prepareHumanToolTrace.ts#prepareHumanToolTrace`. No calculation remains in this primitive; the compiler service owns the trace preparation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanTrace.tool` keeps its promise: Motion primitive. Without a context it returns the `traceAlong` declaration of a held tool point traced at a pace; with a context it returns the prepared part or refusal from `src/internal/motion-compiler/path/prepareTraceTool.ts#prepareTraceTool`. The SDK test coverage in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` (A held tool, A longer path takes longer, and a pace that is not positive is refused by speed) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
