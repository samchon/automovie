# src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a route target and the walkable floor it must stay within as route fields for AutoMovieMotionHumanBase.travel, leaving obstacle and gap traversal to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function names the destination with floorPoint, which wraps the world vector in an identity-rotation frame target, and returns it beside the authored floor without inspecting geometry or planning a path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanNavigation.walkPath declares: It declares a route target and the walkable floor it must stay within as route fields for AutoMovieMotionHumanBase.travel, leaving obstacle and gap traversal to the Motion compiler. The public SDK tests packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.test.ts ("walkPath reaches the destination around a solid on the walkable floor" and "a destination outside the walkable floor is refused with its reason") exercise AutoMovieMotionHumanNavigation.walkPath through AutoMovieMotionCompiler.human by posting its returned target and floor into AutoMovieMotionHumanBase.travel: the hips must arrive at the destination while keeping out of the solid's footprint, and a destination outside the walkable floor must be refused with a reason. The route test currently fails because sample 14 enters the solid at (-0.012, 1.602), and the outside-floor destination is currently accepted.
