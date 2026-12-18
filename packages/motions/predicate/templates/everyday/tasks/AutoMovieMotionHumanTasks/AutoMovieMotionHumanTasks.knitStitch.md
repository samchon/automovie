# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared knit stitch from src/internal/textile-actions/drawLoop.ts#drawLoop for the two held needles, tip waypoints, timing, hand and digit keys, composing the needle moves, grips and digit declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.knitStitch calls drawLoop, which emits the authored waypoint transports, persistent grips and digit key declarations; the Motion compiler fits the hands and tools.
