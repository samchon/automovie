# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the casualty's chest-wall response from src/internal/physical-care/yieldChest.ts#yieldChest for the pressing frame, depth limit and compression window, composing the compression yield and recoil declaration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.cprChestResponse calls yieldChest, which declares the sternum compression interval and displacement limit data from the authored press frame; the Motion compiler solves the chest response.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.cprChestResponse declares: Returns the casualty's chest-wall response from src/internal/physical-care/yieldChest.ts#yieldChest for the pressing frame, depth limit and compression window, composing the compression yield and recoil declaration for the Motion compiler. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
