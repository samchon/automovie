# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Splits a duration into authored shares through src/internal/phase-clock/partitionHumanPhaseDuration.ts#partitionHumanPhaseDuration, multiplying each scalar share by the parameter duration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.partition calls partitionHumanPhaseDuration, a scalar map over the supplied duration and shares with no body, scene or measured motion input.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.partition splits a measured duration by shares. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("partition splits a measured duration by independent shares without mutating them") asserts shares 0.25, 0.5 and 1.5 of 2.4 s give each share times 2.4, the third above 2.4, the shares left unchanged, the same parts on a second call and no parts for no shares.
