# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Brings a held camera to the viewfinder by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.photograph and PHOTOGRAPH_SITES point, other and lens aim data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.photograph separates the framing target and forwards the camera parameters with the cited site names to handToFace; playFaceTask emits the declarations and the Motion compiler solves the camera hold and shutter press.
