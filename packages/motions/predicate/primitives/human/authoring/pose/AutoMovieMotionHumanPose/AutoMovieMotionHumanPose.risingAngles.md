# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.risingAngles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the cited get-up joint angles sit, squat, prone, quadruped, halfKneel and stood from src/internal/floor-support/recovery/GET_UP_POSES.ts#GET_UP_POSES for the compiler's rising posture keys.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.risingAngles structuredClones each stored joint table and calls no solver; the provisional angles remain declaration data consumed by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.risingAngles declares: Returns fresh copies of the cited get-up joint angles sit, squat, prone, quadruped, halfKneel and stood from src/internal/floor-support/recovery/GET_UP_POSES.ts#GET_UP_POSES for the compiler's rising posture keys. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.
