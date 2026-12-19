# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared continuous brush stroke from src/internal/held-surface-actions/strokeBrush.ts#strokeBrush for the held brush, bristle tip, surface frame, polyline, seconds and color inputs, composing the path, pace and grip declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.paintStroke delegates to strokeBrush, which declares the surface-relative tip path, timed material stroke and persistent grip from authored inputs; the Motion compiler solves the hand and brush trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.paintStroke declares: Returns the prepared continuous brush stroke from src/internal/held-surface-actions/strokeBrush.ts#strokeBrush for the held brush, bristle tip, surface frame, polyline, seconds and color inputs, composing the path, pace and grip declarations for the Motion The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
