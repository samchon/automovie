# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the floor heading of a rotation by calling src/internal/reference-frames/humanFrameHeading.ts#humanFrameHeading, which projects its +Z axis with AutoMovieCoreQuaternion.rotateVector; no occurrence is read.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.heading calls humanFrameHeading, an input-only angle conversion of the supplied quaternion using Core rotation and atan2; the result depends on no body, prop or neighbour.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.heading declares: Returns the floor heading of a rotation by calling src/internal/reference-frames/humanFrameHeading.ts#humanFrameHeading, which projects its +Z axis with AutoMovieCoreQuaternion.rotateVector; no occurrence is read. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
