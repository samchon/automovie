# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a trunkLean, neck add and free-hand cover composition on the entered base, using the authored manner, target and intensity with cited flinch rise, return, lean, shift and duck ranges and fixed cut tables; the Motion compiler solves the flinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.flinch builds operands from FLINCH_RISE/RETURN/LEAN/SHIFT/DUCK data, declareFlinchCover declarations, AutoMovieMotionHumanFrame.of and AutoMovieMotionHumanCut tables; the authored intensity selects shares and no solver or pose fit runs in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.flinch declares: Compiles once through AutoMovieMotionCompiler.human a trunkLean, neck add and free-hand cover composition on the entered base, using the authored manner, target and intensity with cited flinch rise, return, lean, shift and duck ranges and fixed cut tables; the The public SDK feature cases in packages/motions/src/executable/cases/feature/reactionFeatures.ts ("startle", "grabbed", "shoved"); packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
