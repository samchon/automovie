# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.rubEyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Rubs the nose bridge by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.rubEyes, composing the two-pass stroke and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.rubEyes only selects the cited rubEyes row and forwards it through handToFace; playFaceTask builds the declaration and the Motion compiler fits the hand contact.
