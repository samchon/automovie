# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.entered

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that keeps the entered posture and supports, carrying optional entry requirements and arms whose bearings another part takes over, and returns an entered part declaration for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal entered operation with the supplied props or an empty default and calls no helper; the compiler reads and preserves the entered base.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.entered declares: It declares a base that keeps the entered posture and supports, carrying optional entry requirements and arms whose bearings another part takes over, and returns an entered part declaration for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("entered keeps the entry posture, admits only the required base and releases the named arm bearing") verifies AutoMovieMotionHumanBase.entered through AutoMovieMotionCompiler.human: the entry pose is held through the clock, the declared base requirement admits standing and refuses seated on the base axis, releaseArm removes the right-hand entry support while keeping the left foot, and the result repeats deterministically with continuous posture.
