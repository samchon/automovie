# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.dropFromBranch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a branch drop through hangDrop, which declares AutoMovieMotionHumanFlight.fall and AutoMovieMotionHumanFlight.land on hold, release and land phases and returns the prepared drop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hangDrop uses only the authored holdSeconds and literal event names to build fall and landing declarations and compiles via prepareBuiltinMotion; fall timing and touchdown are computed by the compiler.
