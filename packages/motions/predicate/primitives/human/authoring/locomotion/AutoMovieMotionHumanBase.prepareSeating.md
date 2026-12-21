# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The phase clock takes the descent, forward pitch, settling, crossing and hold durations from the caller. The same cue names place the support keys. The compiler resolves the seat and the crossing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.prepareSeating`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
