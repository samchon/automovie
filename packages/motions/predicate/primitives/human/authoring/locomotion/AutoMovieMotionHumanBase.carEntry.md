# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares entering a car seat leg first as timed sided support with left and right lead options, returning the operation, seat target and phase clock for the Motion compiler to place.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The leading foot uses its linked rest from seated and the other from swung. The leading hand requests the linked grip at seated. The compiler chooses the lead from the approach and resolves links at the carrier pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The runtime case in `src/templates/carrier/AutoMovieMotionHumanCar.test.ts` checks the order of the entry cues, the linked rest times, and continuity into a seated action.

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.carEntry declares: It declares entering a car seat leg first as timed sided support with left and right lead options, returning the operation, seat target and phase clock for the Motion compiler to place. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("carEntry enters a car seat leg first on its own clock and ends seated") verifies AutoMovieMotionHumanBase.carEntry through AutoMovieMotionCompiler.human: the timed sided entry compiles from the seat frame to a seated end, a shorter authored hold shortens the resulting clock, and the prepared motion repeats deterministically with continuous in-range posture.
