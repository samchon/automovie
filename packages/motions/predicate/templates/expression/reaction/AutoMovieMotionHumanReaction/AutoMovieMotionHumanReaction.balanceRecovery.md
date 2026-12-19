# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a wait/disturbed answerForce composition on the enteredStanding base with a capture-step operand from AutoMovieMotionHumanStep.capture and the authored impulse and recover seconds; the Motion compiler solves the balance recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.balanceRecovery uses AutoMovieMotionHumanCut.table for its interrupt table, AutoMovieMotionHumanStep.capture for the step declaration and the authored phase lengths, then invokes the compiled composition; no balance or stepping calculation occurs in this template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.balanceRecovery declares: Compiles once through AutoMovieMotionCompiler.human a wait/disturbed answerForce composition on the enteredStanding base with a capture-step operand from AutoMovieMotionHumanStep.capture and the authored impulse and recover seconds; the Motion compiler solves The public SDK feature cases in packages/motions/src/executable/cases/feature/reactionFeatures.ts ("startle", "grabbed", "shoved"); packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
