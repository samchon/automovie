# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a horizontal floor frame declaration and its frame readers from src/internal/reference-frames/prepareHumanReferenceFloor.ts#prepareHumanReferenceFloor for the authored world origin and yaw; the readers convert coordinates of those parameters only.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.floor delegates to prepareHumanReferenceFloor, whose prepareHumanFrame, humanFrameForward and humanFrameTurn helpers perform closed coordinate transforms of the two authored parameters; no body, scene or motion value is solved.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.floor declares: Returns a horizontal floor frame declaration and its frame readers from src/internal/reference-frames/prepareHumanReferenceFloor.ts#prepareHumanReferenceFloor for the authored world origin and yaw; the readers convert coordinates of those parameters only. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("floor converts world and local points and heading projects the forward axis") calls floor at an offset origin and yaw 0 and 90, checks origin, yaw and forward, world and local point and direction round trips, offset points, and that the turn quaternion rotates +Z to forward.
