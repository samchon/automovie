# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhasesAimed phase length { type: "aimed", ...props }; the Motion compiler measures the travel and the target and times the movement at the performer's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.accuracy spreads the reach and target under the aimed tag; it applies no Fitts law and reads no skill.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.accuracy times a movement that stops on a target. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("accuracy declares an aimed movement the compiler times by Fitts's law at skill, a point timed at the smallest width") compiles a 0.5 m reach to a 0.1 m target as a phase length and asserts it lasts intercept + slope log2(0.5/0.1 + 1) with the generic novice mechanisms at skill 0 and the elite ones at skill 1, the elite faster; that the motion reports the intercept and slope; and that a 0 m target is timed at AutoMovieMotionHumanVariation.POINT.
