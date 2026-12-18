# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Raises a cigarette to the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.smoke and a cited 1.6 to 2.1 second hold range.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.smoke composes handToFace with the smoke row and the sourced dwell range; playFaceTask declares the approach, mouth contact and return while the Motion compiler computes the motion.
