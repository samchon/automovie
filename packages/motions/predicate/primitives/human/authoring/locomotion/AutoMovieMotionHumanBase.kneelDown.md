# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneelDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The caller supplies the lead knee, posture, contact cues and the end of any hand rest on a thigh. The compiler locates each support.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.kneelDown declares: It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("kneelDown lowers onto the requested knee and rises back to standing") verifies AutoMovieMotionHumanBase.kneelDown through AutoMovieMotionCompiler.human: the authored one-knee descent compiles to a kneeling end with its contacts, the rising option returns to standing, and the valid motion repeats deterministically with continuous in-range posture.
