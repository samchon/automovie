# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

## @evidence ../../../../../../src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

This primitive gives the scalar ends and profile to `src/primitives/compiler/AutoMovieMotionTimingCompiler.ts#AutoMovieMotionTimingCompiler.progress` and returns its reader result. The compiler checks for coincident ends in `src/internal/phase-clock/prepareHumanPhaseProgress.ts#prepareHumanPhaseProgress`. The service `src/internal/phase-clock/prepareScalarProgress.ts#prepareScalarProgress` fixes the length and prepares the linear or minimum-jerk profile. Its reader clamps progress to the unit interval on each sample.
