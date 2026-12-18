# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Presents a held or implied phone at eye level by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.selfie and the authored phone parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.selfie forwards through handToFace and playFaceTask with the cited selfie row; the Motion compiler solves the presentation reach and framing.
