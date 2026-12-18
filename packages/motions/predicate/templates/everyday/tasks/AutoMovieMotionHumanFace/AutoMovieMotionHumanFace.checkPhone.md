# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Raises a held or implied phone for reading by delegating to AutoMovieMotionHumanFace.handToFace with point "screen", kind "read" and the authored phone parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.checkPhone composes handToFace with the literal screen read selection, leaving the face target, hand placement and stroke declarations to playFaceTask and their solving to the Motion compiler.
