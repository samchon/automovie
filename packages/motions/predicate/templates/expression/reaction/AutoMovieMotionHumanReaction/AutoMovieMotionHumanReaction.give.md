# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a head lookTilt or trunkLean or sided reaction on the entered base, selecting the part, way, target and intensity from authored values and cited give rise, hold, return, lean, shift, tilt and turn ranges; the Motion compiler solves it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.give emits literal window, lookTilt, trunkLean and sided declarations with AutoMovieMotionHumanFrame.of targets and AutoMovieMotionHumanCut tables; no yield pose or head turn is computed in the template.
