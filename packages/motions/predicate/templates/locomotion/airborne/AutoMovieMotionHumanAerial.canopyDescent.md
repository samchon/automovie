# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.canopyDescent

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a free fall and canopy descent through aerialCanopyDescent, which declares an AutoMovieMotionHumanFlight.fall from start through deploy to end and sequences fall, deploy and full phases before returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialCanopyDescent only places the authored canopy, free-fall and open-instant props into the Flight.fall operation and references that operation in timing phases, binding them to its module-constant AutoMovieMotionCompiler.human composition; canopy inflation and descent are resolved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAerial.canopyDescent declares: Runs a free fall and canopy descent through aerialCanopyDescent, which declares an AutoMovieMotionHumanFlight.fall from start through deploy to end and sequences fall, deploy and full phases before returning the prepared descent. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
