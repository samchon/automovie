# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lyingAngles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the cited lying key joint angles from src/internal/floor-support/recovery/LIE_DOWN_POSES.ts#LIE_DOWN_POSES for supine, prone, lateralLeft and lateralRight; the Motion compiler poses the joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.lyingAngles only structuredClones the four stored joint tables; it performs no pose solve or interpolation and retains the provisional data table for the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.lyingAngles lists the joint angles of the lying keys. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts its keys are exactly lateralLeft, lateralRight, prone and supine.
