# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartReachBoth declaration from src/internal/reach/declareCrossedArms.ts#declareCrossedArms, folding the right forearm over the left; the Motion compiler places both palms and arms.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.crossed delegates to declareCrossedArms, which emits the folded-elbow preset, palm goals on the opposite upper arm and rest relation using provisional shares; it solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.crossed declares: Returns an IAutoMovieMotionHumanPartReachBoth declaration from src/internal/reach/declareCrossedArms.ts#declareCrossedArms, folding the right forearm over the left; the Motion compiler places both palms and arms. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
