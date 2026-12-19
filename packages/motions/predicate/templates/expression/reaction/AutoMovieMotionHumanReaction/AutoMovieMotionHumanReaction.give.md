# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a head lookTilt or trunkLean or sided reaction on the entered base, selecting the part, way, target and intensity from authored values and cited give rise, hold, return, lean, shift, tilt and turn ranges; the Motion compiler solves it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.give emits literal window, lookTilt, trunkLean and sided declarations with AutoMovieMotionHumanFrame.of targets and AutoMovieMotionHumanCut tables; no yield pose or head turn is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.give declares: Compiles once through AutoMovieMotionCompiler.human a head lookTilt or trunkLean or sided reaction on the entered base, selecting the part, way, target and intensity from authored values and cited give rise, hold, return, lean, shift, tilt and turn ranges; the The public SDK test packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") exercises this behavior through the public SDK and checks the compiled result.
