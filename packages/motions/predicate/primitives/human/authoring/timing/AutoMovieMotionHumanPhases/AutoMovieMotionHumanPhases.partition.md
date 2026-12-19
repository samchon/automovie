# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Splits a duration into authored shares through src/internal/phase-clock/partitionHumanPhaseDuration.ts#partitionHumanPhaseDuration, multiplying each scalar share by the parameter duration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.partition calls partitionHumanPhaseDuration, a scalar map over the supplied duration and shares with no body, scene or measured motion input.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.partition declares: Splits a duration into authored shares through src/internal/phase-clock/partitionHumanPhaseDuration.ts#partitionHumanPhaseDuration, multiplying each scalar share by the parameter duration. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
