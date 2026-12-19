# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the warpEffector declaration { type: "warpEffector", props }; the Motion compiler's warpEffector operation brings a hand or foot onto its target over the window when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.effector wraps the effector, target, window, frame and mode under the warpEffector tag; it reads no bone and solves no limb.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.effector lands a hand or a foot on a target at an instant. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts ("effector declares a warp that brings the wrist onto its target at the landing instant in the world or root frame") compiles a warp of the right wrist to a point offset 8, 4 and 6 cm from where it entered and asserts the shown wrist is within 1 mm of the target at the landing, the left wrist stays within 1 mm of its entry, and the skew mode in the root frame also lands within 1 mm. The test "effector is refused through the compiler for an effector that is no hand or foot" asserts the head is refused on operands[0].props.effector.
