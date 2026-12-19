# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Splits a duration into authored shares through src/internal/phase-clock/partitionHumanPhaseDuration.ts#partitionHumanPhaseDuration, multiplying each scalar share by the parameter duration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.partition calls partitionHumanPhaseDuration, a scalar map over the supplied duration and shares with no body, scene or measured motion input.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.partition scales each authored share by a parameter duration without mutating the share array. The public SDK test 'partitions a measured duration by independent shares without mutating them' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verifies each scaled share, sum exceeding the total for a share above one, deterministic repeats and the empty list.
