# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.risingAngles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the cited get-up joint angles sit, squat, prone, quadruped, halfKneel and stood from src/internal/floor-support/recovery/GET_UP_POSES.ts#GET_UP_POSES for the compiler's rising posture keys.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.risingAngles structuredClones each stored joint table and calls no solver; the provisional angles remain declaration data consumed by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.risingAngles lists the joint angles of the get-up keys. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts its keys are exactly halfKneel, prone, quadruped, sit, squat and stood, and that zeroing one copy's sitting left hip leaves the next call's angles unchanged.
