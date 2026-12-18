# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared running stitch from src/internal/textile-actions/passNeedle.ts#passNeedle for the held needle, tip, fabric frame, stitch waypoints, timing, hand and digit keys, composing the needle path, grips and digit declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.sewStitch delegates to passNeedle, which emits the authored needle-point transports, pinch grip and digit key declarations; the Motion compiler solves the stitch path and finger poses.
