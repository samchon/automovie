# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Drops from a ledge through hangDrop, which declares a fall and a two-foot landing on hold, release and land phases and returns the prepared drop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

dropDown forwards the authored branch-drop context to hangDrop, which only creates literal Flight.fall and Flight.land operands from holdSeconds and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler computes the fall and landing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.dropDown declares: Drops from a ledge through hangDrop, which declares a fall and a two-foot landing on hold, release and land phases and returns the prepared drop. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
