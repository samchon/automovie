# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a standing foot kept until the named leaving instant as a footPlant operation from start to end with no fall, delegated to the Motion compiler for bearing and clearance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It forwards the side and end to the local plant declaration builder with the literal start and zero fall values, adding no arithmetic or solver; the compiler evaluates the plant.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.keep declares: It declares a standing foot kept until the named leaving instant as a footPlant operation from start to end with no fall, delegated to the Motion compiler for bearing and clearance. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
