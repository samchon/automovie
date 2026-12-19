# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only assembles the literal phase lengths, conditional crossed split phases and the sitDown operation from authored hold, seat, back and legs data; it solves no descent, seat contact or crossing and leaves timing and pose to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.prepareSeating declares: It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
