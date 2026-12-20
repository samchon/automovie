# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The phase clock takes the descent, forward pitch, settling, crossing and hold durations from the caller. The same cue names place the support keys. The compiler resolves the seat and the crossing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.prepareSeating declares: It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("prepareSeating returns a timed sit with a crossed option and a seated end") exercises AutoMovieMotionHumanBase.prepareSeating through AutoMovieMotionCompiler.human: the returned seating clock compiles to a seated motion of the authored length with deterministic continuous in-range posture, while the crossed-leg variant is expected to compile to a seated motion with its crossed event and longer hold; the compiler currently refuses that variant at contacts[1].target, missing by 511.2 mm and turning 82.1 degrees at 2.3 s.
