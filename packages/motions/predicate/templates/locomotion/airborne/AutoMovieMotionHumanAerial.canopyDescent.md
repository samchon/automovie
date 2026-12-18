# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.canopyDescent

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a free fall and canopy descent through aerialCanopyDescent, which declares an AutoMovieMotionHumanFlight.fall from start through deploy to end and sequences fall, deploy and full phases before returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialCanopyDescent only places the authored canopy, free-fall and open-instant props into the Flight.fall operation and references that operation in timing phases, compiling via prepareBuiltinMotion; canopy inflation and descent are resolved by the compiler.
