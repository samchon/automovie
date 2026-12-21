# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartReachBoth declaration from src/internal/reach/declareCrossedArms.ts#declareCrossedArms, folding the right forearm over the left; the Motion compiler places both palms and arms.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.crossed delegates to declareCrossedArms, which emits the folded-elbow preset, palm goals on the opposite upper arm and rest relation using provisional shares; it solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"arm, solve, level, forearmLevel and crossed declare bend policies and crossed-arm operations"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts` exercises `AutoMovieMotionHumanBend.crossed`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
