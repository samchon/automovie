# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.carryWorkLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared shared-load carry from src/internal/worksite-actions/carryLoad.ts#carryLoad for the standing performer, load, common course, holders, route, travel and settle seconds, composing the shared load and grip declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.carryWorkLoad delegates to carryLoad, which emits the shared load poses, holder grips, floor route and phase declarations from the authored fields; the Motion compiler solves the coupled carry and stepping.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.carryWorkLoad declares: Returns the prepared shared-load carry from src/internal/worksite-actions/carryLoad.ts#carryLoad for the standing performer, load, common course, holders, route, travel and settle seconds, composing the shared load and grip declarations for the Motion The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
