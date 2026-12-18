# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates ladder access climbing to climbCourse with a ladder route built from the authored ladder, rungs and landing, returning the prepared climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbLadderAccess only constructs the literal ladder route record and passes it to climbCourse, which declares a climb operand over the authored seconds parameter and compiles through prepareBuiltinMotion; each rung, rail and edge contact is solved by the compiler.
