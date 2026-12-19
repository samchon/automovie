# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the warpRoot declaration { type: "warpRoot", props }; the Motion compiler's warpRoot operation brings the root onto its target over the window when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.root wraps the target, window, mode and mask under the warpRoot tag; it reads no frame and displaces nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.root lands the root on a target at an instant. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts ("root declares a warp that lands the root on its target at the landing instant, by displacement or skew, and holds it") compiles a warp to a point 0.25 m along +X and asserts the root is at its entry at 0 s, strictly between entry and target at 0.25 s, on the target within 1 mm at 0.5 s and still there at 1 s, that the skew mode also lands within 1 mm, and that a second compile reads the same posture. The test "root's mask weighs the axes: a zero translation mask leaves the root where it entered" asserts a zero translation mask keeps the root at its entry, and "root is refused through the compiler for a landing before the window opens and a mask weight outside 0 to 1" asserts the paths operands[0].props.time and operands[0].props.mask.translation.x.
