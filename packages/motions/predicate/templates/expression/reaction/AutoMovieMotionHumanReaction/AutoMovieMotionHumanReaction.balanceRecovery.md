# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a wait/disturbed answerForce composition on the enteredStanding base with a capture-step operand from AutoMovieMotionHumanStep.capture and the authored impulse and recover seconds; the Motion compiler solves the balance recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.balanceRecovery uses AutoMovieMotionHumanCut.table for its interrupt table, AutoMovieMotionHumanStep.capture for the step declaration and the authored phase lengths, then invokes the compiled composition; no balance or stepping calculation occurs in this template.
