# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares falling until the ground or until a line stops the body as a flightFall operation with the authored exit velocity, drag, canopy or line, landing, postures and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal flightFall declaration with props unchanged and calls no helper; drag, canopy descent, line arrest and landing timing are computed by the compiler.
