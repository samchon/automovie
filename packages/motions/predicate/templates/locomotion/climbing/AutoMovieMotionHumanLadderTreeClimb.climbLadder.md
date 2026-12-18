# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls climbCourse with the authored ladder, rung count and entered grips as a ladder route, returning the prepared ladder climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbLadder builds only the ladder route declaration and relies on climbCourse to wrap the climb operand over the authored seconds parameter and compile via prepareBuiltinMotion; grip and rung placement stay with the compiler.
