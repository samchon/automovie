# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Brings the left wrist to a watch glance by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.checkWatch and hand "left", composing the row's face descent and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.checkWatch forwards to handToFace and playFaceTask with the cited habit-row data; the Motion compiler solves the wrist reach and hand pose.
