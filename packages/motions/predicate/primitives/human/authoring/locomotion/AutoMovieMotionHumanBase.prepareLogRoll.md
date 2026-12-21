# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed sideways log roll on a clock as long as the roll, declaring a long-axis tumble by half turns or toward a floor point with a rolling phase referencing it for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only constructs the literal tumble operation and clock phase from authored count, direction, target and manner, dividing the signed half-turn count by two as turn units; it computes no roll motion and leaves placement and timing to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.prepareLogRoll`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
