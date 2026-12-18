# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Draws a lipstick tip across the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.applyLipstick and the authored hand or prop parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.applyLipstick calls handToFace with the cited lipstick row; the row's mouth target and stroke declarations are solved by the Motion compiler.
