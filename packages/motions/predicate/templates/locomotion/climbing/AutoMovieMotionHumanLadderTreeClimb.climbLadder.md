# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls climbCourse with the authored ladder, rung count and entered grips as a ladder route, returning the prepared ladder climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbLadder builds only the ladder route declaration and relies on climbCourse to bind the climb operand to its module-constant AutoMovieMotionCompiler.human composition over the authored seconds parameter; grip and rung placement stay with the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.climbLadder declares: Calls climbCourse with the authored ladder, rung count and entered grips as a ladder route, returning the prepared ladder climb. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
