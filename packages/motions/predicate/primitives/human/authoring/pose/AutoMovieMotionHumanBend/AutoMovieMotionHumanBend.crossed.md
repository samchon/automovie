# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartReachBoth declaration from src/internal/reach/declareCrossedArms.ts#declareCrossedArms, folding the right forearm over the left; the Motion compiler places both palms and arms.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.crossed delegates to declareCrossedArms, which emits the folded-elbow preset, palm goals on the opposite upper arm and rest relation using provisional shares; it solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.crossed declares: Returns an IAutoMovieMotionHumanPartReachBoth declaration folding both palms onto the opposite upper arms with optional timing and rest options. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("crossed folds both palms onto opposite upper arms with the authored timing options") calls crossed with folded, part and back instants and with only folded, checks a reachBoth with left and right side arms, the left goal targeting the rightUpperArm front segment over folded-to-part timing, the right rest on leftLowerArm, and back carried when authored and absent otherwise.
