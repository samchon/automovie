# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates ladder access climbing to climbCourse with a ladder route built from the authored ladder, rungs and landing, returning the prepared climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbLadderAccess only constructs the literal ladder route record and passes it to climbCourse, which binds a climb operand to its module-constant AutoMovieMotionCompiler.human composition over the authored seconds parameter; each rung, rail and edge contact is solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess declares: Delegates ladder access climbing to climbCourse with a ladder route built from the authored ladder, rungs and landing, returning the prepared climb. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
