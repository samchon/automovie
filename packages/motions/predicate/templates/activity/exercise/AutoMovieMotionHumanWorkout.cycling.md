# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Turns an exercise-bike crank through performMachineRide, declaring drive phases, crank travel keys and the cached human composition with a ride base, gripOn handles and drive effects, and returning the prepared ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

cycling derives numbered drive cue names and crank travel values 360 times the authored count from the params, while performMachineRide compiles its cached composition once through AutoMovieMotionCompiler.human and passes Base.ride, Grip.on and drive declarations; the compiler solves pedaling and seat support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.cycling declares: Turns an exercise-bike crank through performMachineRide, declaring drive phases, crank travel keys and the cached human composition with a ride base, gripOn handles and drive effects, and returning the prepared ride. The public SDK feature cases in packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts ("machine-cycling", "ride", "machine-rowing") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
