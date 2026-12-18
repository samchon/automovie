# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the casualty's chest-wall response from src/internal/physical-care/yieldChest.ts#yieldChest for the pressing frame, depth limit and compression window, composing the compression yield and recoil declaration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.cprChestResponse calls yieldChest, which declares the sternum compression interval and displacement limit data from the authored press frame; the Motion compiler solves the chest response.
