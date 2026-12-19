# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's carry, a timed `traceAlong` stroke over the pen tip's authored vertices in the paper frame, and approach/stroke/lift phases with each segment's seconds, decisive at `strokeStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/surface-writing/prepareHeldToolWritingAction.ts#prepareHeldToolWritingAction`, which only maps authored segments, vertices and durations into phase records, a polyline trace operand and the precompiled `HELD_TOOL_WRITE` binding. The Motion compiler solves the pen, grip and traced path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHeldTool.write` keeps its promise: Motion template. It composes a held tool's carry, a timed `traceAlong` stroke over the pen tip's authored vertices in the paper frame, and approach/stroke/lift phases with each segment's seconds, decisive at `strokeStart`. The SDK test coverage in `packages/motions/src/executable/cases/feature/writingFeatures.ts` (handling-write-stroke) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
