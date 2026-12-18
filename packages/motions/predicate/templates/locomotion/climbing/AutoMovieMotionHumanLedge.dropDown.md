# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Drops from a ledge through hangDrop, which declares a fall and a two-foot landing on hold, release and land phases and returns the prepared drop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

dropDown forwards the authored branch-drop context to hangDrop, which only creates literal Flight.fall and Flight.land operands from holdSeconds and compiles via prepareBuiltinMotion; the compiler computes the fall and landing.
