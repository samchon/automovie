# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's carry, a timed `traceAlong` stroke over the pen tip's authored vertices in the paper frame, and approach/stroke/lift phases with each segment's seconds, decisive at `strokeStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/surface-writing/prepareHeldToolWritingAction.ts#prepareHeldToolWritingAction`, which only maps authored segments, vertices and durations into phase records, a polyline trace operand and the precompiled `HELD_TOOL_WRITE` binding. The Motion compiler solves the pen, grip and traced path.
