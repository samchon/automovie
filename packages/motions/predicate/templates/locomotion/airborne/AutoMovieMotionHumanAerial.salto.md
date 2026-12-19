# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.salto

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a somersaulting or twisting jump through aerialSalto, combining aerialCourse with AutoMovieMotionHumanFlight.takeoff and rotate over the authored push and flight phases to return the prepared salto.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialSalto builds the literal course, turn and phase declarations from the authored apex, spot, turns and shape and binds them to its module-constant AutoMovieMotionCompiler.human composition; aerialCourse only copies authored data, and the compiler computes the rotated flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAerial.salto declares: Runs a somersaulting or twisting jump through aerialSalto, combining aerialCourse with AutoMovieMotionHumanFlight.takeoff and rotate over the authored push and flight phases to return the prepared salto. The public SDK feature cases in packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts ("gymnastics-handstand", "gymnastics", "salto") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
