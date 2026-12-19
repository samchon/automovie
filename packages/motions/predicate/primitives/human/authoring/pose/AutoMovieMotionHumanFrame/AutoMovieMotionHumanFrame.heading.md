# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the floor heading of a rotation by calling src/internal/reference-frames/humanFrameHeading.ts#humanFrameHeading, which projects its +Z axis with AutoMovieCoreQuaternion.rotateVector; no occurrence is read.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.heading calls humanFrameHeading, an input-only angle conversion of the supplied quaternion using Core rotation and atan2; the result depends on no body, prop or neighbour.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.heading declares: Returns the floor heading of a rotation by calling src/internal/reference-frames/humanFrameHeading.ts#humanFrameHeading, which projects its +Z axis with AutoMovieCoreQuaternion.rotateVector; no occurrence is read. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("floor converts world and local points and heading projects the forward axis") calls heading on identity, positive and negative yaw rotations and a pitched rotation, checks 0, 90, -45 and 0 degrees respectively.
