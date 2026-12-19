# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's carry, a timed `traceAlong` stroke over the pen tip's authored vertices in the paper frame, and approach/stroke/lift phases with each segment's seconds, decisive at `strokeStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/surface-writing/prepareHeldToolWritingAction.ts#prepareHeldToolWritingAction`, which only maps authored segments, vertices and durations into phase records, a polyline trace operand and the precompiled `HELD_TOOL_WRITE` binding. The Motion compiler solves the pen, grip and traced path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHeldTool.write: Motion template. It composes a held tool's carry, a timed `traceAlong` stroke over the pen tip's authored vertices in the paper frame, and approach/stroke/lift phases with each segment's seconds, decisive at `strokeStart`. The feature case `handling-write-stroke` in `packages/motions/src/executable/cases/feature/writingFeatures.ts` stages a fixed stock bar table with a stock paper and pen on its top. An average woman picks up the pen by its `grip` with the right hand and brings its tip to the ready point above the paper's `face`. She then writes a two-segment stroke of 0.23 s and 0.32 s in the paper's frame, with 0.2 s approach and 0.25 s lift. The case requires `strokeStart` before `strokeEnd`; the tip to travel across the floor plan by more than the site tolerance, but to rise or fall by no more than it, between them; and the tip to rise by more than the site tolerance from `strokeEnd` to the film's end.
