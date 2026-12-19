# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a trunkLean and footSlide composition on the enteredStanding base with the authored side, slip and recover seconds and lean and travel values; the Motion compiler solves the heel slide and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.slipOnIce constructs the timing names slipped, caught and recovered, the heading lean and footSlide operands from its parameters, and applies the compiled composition; it computes no foot trajectory or body balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.slipOnIce declares: Compiles once through AutoMovieMotionCompiler.human a trunkLean and footSlide composition on the enteredStanding base with the authored side, slip and recover seconds and lean and travel values; the Motion compiler solves the heel slide and recovery. The public SDK feature cases in packages/motions/src/executable/cases/feature/reactionFeatures.ts ("startle", "grabbed", "shoved") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
