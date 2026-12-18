# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns timed seating on a clock reaching descent, forward, seat contact, seated and optional crossed cues, pairing the sitDown support declaration with phase declarations for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only assembles the literal phase lengths, conditional crossed split phases and the sitDown operation from authored hold, seat, back and legs data; it solves no descent, seat contact or crossing and leaves timing and pose to the compiler.
