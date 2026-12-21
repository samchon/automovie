# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares entering a car seat leg first as timed sided support with left and right lead options, returning the operation, seat target and phase clock for the Motion compiler to place.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The leading foot uses its linked rest from seated and the other from swung. The leading hand requests the linked grip at seated. The compiler chooses the lead from the approach and resolves links at the carrier pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.carEntry`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
