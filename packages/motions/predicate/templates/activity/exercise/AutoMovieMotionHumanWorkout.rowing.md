# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Rows an ergometer through performMachineRide, declaring catch, legsEnd, finish, handsAway and returned phases with seat and handle travel keys and a cached human ride composition, returning the prepared rowing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

rowing maps authored count, strokes and part seconds into literal phase and drive key records through its local slide helper and compiles the cached composition once with AutoMovieMotionCompiler.human; the compiler computes the seat, handle, foot and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.rowing declares: Rows an ergometer through performMachineRide, declaring catch, legsEnd, finish, handsAway and returned phases with seat and handle travel keys and a cached human ride composition, returning the prepared rowing. The public SDK feature cases in packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts ("machine-cycling", "ride", "machine-rowing") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
