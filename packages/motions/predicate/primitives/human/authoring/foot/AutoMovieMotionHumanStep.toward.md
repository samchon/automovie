# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.toward

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares travel to a root frame between two instants and standing there facing its way as a travel operation built through AutoMovieMotionHumanBase.travel, with the Motion compiler resolving the route.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It forwards the authored frame and window props unchanged to the Base.travel primitive and performs no local arithmetic or helper work; all path and stance computation belongs to the compiler.
