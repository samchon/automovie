# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared underbody reach from src/internal/worksite-actions/reachUnderbody.ts#reachUnderbody for the lying entry, working hand, inspection frame and approach, hold and withdraw seconds, composing the palm contact and return declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.workUnderCar calls reachUnderbody, which declares the palm reach, contact window and return with the lying supports preserved; the Motion compiler solves the arm and body clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.workUnderCar declares: Returns the prepared underbody reach from src/internal/worksite-actions/reachUnderbody.ts#reachUnderbody for the lying entry, working hand, inspection frame and approach, hold and withdraw seconds, composing the palm contact and return declarations. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
