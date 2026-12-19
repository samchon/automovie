# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a horizontal floor frame declaration and its frame readers from src/internal/reference-frames/prepareHumanReferenceFloor.ts#prepareHumanReferenceFloor for the authored world origin and yaw; the readers convert coordinates of those parameters only.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.floor delegates to prepareHumanReferenceFloor, whose prepareHumanFrame, humanFrameForward and humanFrameTurn helpers perform closed coordinate transforms of the two authored parameters; no body, scene or motion value is solved.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.floor declares: Returns a horizontal floor frame declaration and its frame readers from src/internal/reference-frames/prepareHumanReferenceFloor.ts#prepareHumanReferenceFloor for the authored world origin and yaw; the readers convert coordinates of those parameters only. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
