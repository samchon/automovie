# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared knit stitch from src/internal/textile-actions/drawLoop.ts#drawLoop for the two held needles, tip waypoints, timing, hand and digit keys, composing the needle moves, grips and digit declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.knitStitch calls drawLoop, which emits the authored waypoint transports, persistent grips and digit key declarations; the Motion compiler fits the hands and tools.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.knitStitch declares: Returns the prepared knit stitch from src/internal/textile-actions/drawLoop.ts#drawLoop for the two held needles, tip waypoints, timing, hand and digit keys, composing the needle moves, grips and digit declarations for the Motion compiler. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
