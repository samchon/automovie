# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed sideways log roll on a clock as long as the roll, declaring a long-axis tumble by half turns or toward a floor point with a rolling phase referencing it for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only constructs the literal tumble operation and clock phase from authored count, direction, target and manner, dividing the signed half-turn count by two as turn units; it computes no roll motion and leaves placement and timing to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.prepareLogRoll declares: It returns a timed sideways log roll on a clock as long as the roll, declaring a long-axis tumble by half turns or toward a floor point with a rolling phase referencing it for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
