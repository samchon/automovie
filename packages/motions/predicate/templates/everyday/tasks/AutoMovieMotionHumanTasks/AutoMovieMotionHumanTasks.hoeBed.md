# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the short hand-hoe stroke from src/internal/held-surface-actions/drawHoe.ts#drawHoe for the held hoe, blade site, bed frame, raised, bite, pullEnd and lifted waypoints and authored phase lengths.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.hoeBed calls drawHoe, which declares the fixed tool-tip transport waypoints, grip carriage and soil-contact stages from the authored bed coordinates; the Motion compiler solves the arm and tool path.
