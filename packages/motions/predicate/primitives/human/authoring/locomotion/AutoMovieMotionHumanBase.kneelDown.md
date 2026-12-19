# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneelDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareKneeling, which assembles literal contacts and keys from authored knees, times, lead, palm and hand data, drawing the kneeling posture from LIE_DOWN_POSES and getUpHalfKneelingPose and the standing key from STOOD_POSTURE; no pose or contact placement is solved there, and the compiler computes the kneel.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.kneelDown declares: It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
