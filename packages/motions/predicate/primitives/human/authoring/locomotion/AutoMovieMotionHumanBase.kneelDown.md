# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneelDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareKneeling, which assembles literal contacts and keys from authored knees, times, lead, palm and hand data, drawing the kneeling posture from LIE_DOWN_POSES and getUpHalfKneelingPose and the standing key from STOOD_POSTURE; no pose or contact placement is solved there, and the compiler computes the kneel. Without a named lead it states both sides as a `sided` operation under the dominant-foot rule, which the compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.kneelDown declares: It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("kneelDown lowers onto the requested knee and rises back to standing") verifies AutoMovieMotionHumanBase.kneelDown through AutoMovieMotionCompiler.human: the authored one-knee descent compiles to a kneeling end with its contacts, the rising option returns to standing, and the valid motion repeats deterministically with continuous in-range posture.
