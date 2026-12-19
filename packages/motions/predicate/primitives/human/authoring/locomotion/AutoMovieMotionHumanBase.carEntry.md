# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares entering a car seat leg first as timed sided support with left and right lead options, returning the operation, seat target and phase clock for the Motion compiler to place.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls seatTarget and declareCarEntry, both of which only build site or world targets and literal support contacts, posture keys and fixed phase declarations from the seat definition; no door clearance, leg trajectory or seating pose is computed here, and the compiler resolves the entry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.carEntry declares: It declares entering a car seat leg first as timed sided support with left and right lead options, returning the operation, seat target and phase clock for the Motion compiler to place. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
