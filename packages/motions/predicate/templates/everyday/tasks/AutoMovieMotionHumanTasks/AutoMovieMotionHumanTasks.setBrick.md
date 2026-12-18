# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared brick placement from src/internal/worksite-actions/layBrick.ts#layBrick for the held brick, hand, bedding site, course frame and approach, bed and withdraw seconds, composing the placement, release and custody declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.setBrick calls layBrick, which builds the bedding alignment, dwell, grip release and hand withdrawal declarations from authored frames and lengths; the Motion compiler solves the placement.
