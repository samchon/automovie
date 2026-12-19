# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.dropFromBranch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a branch drop through hangDrop, which declares AutoMovieMotionHumanFlight.fall and AutoMovieMotionHumanFlight.land on hold, release and land phases and returns the prepared drop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hangDrop uses only the authored holdSeconds and literal event names to build fall and landing declarations and binds them to its module-constant AutoMovieMotionCompiler.human composition; fall timing and touchdown are computed by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.dropFromBranch declares: Runs a branch drop through hangDrop, which declares AutoMovieMotionHumanFlight.fall and AutoMovieMotionHumanFlight.land on hold, release and land phases and returns the prepared drop. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
