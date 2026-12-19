# src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a route target and the walkable floor it must stay within as route fields for AutoMovieMotionHumanBase.travel, leaving obstacle and gap traversal to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function names the destination with floorPoint, which wraps the world vector in an identity-rotation frame target, and returns it beside the authored floor without inspecting geometry or planning a path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanNavigation.walkPath declares: It declares a route target and the walkable floor it must stay within as route fields for AutoMovieMotionHumanBase.travel, leaving obstacle and gap traversal to the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
