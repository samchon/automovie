# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a velocity-only launch with a simultaneous two-foot landing as a flightImpact operation carrying the authored launch, instants, landing part, surface and postures for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal flightImpact declaration from its props unchanged and calls no helper; launch velocity handling and touchdown absorption are computed by the compiler.
