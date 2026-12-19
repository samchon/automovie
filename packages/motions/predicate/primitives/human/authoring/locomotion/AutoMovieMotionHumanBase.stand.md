# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares quiet standing over the entered feet with settling, sway and optional surface as a stand part carrying the authored sway, signing side and surface to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal stand operation with the supplied props or an empty default and calls no helper; settling and sway are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.stand declares: It declares quiet standing over the entered feet with settling, sway and optional surface as a stand part carrying the authored sway, signing side and surface to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("stand settles over the entered feet, honours sway, and refuses a non-standing entry") verifies AutoMovieMotionHumanBase.stand through AutoMovieMotionCompiler.human: zero sway holds the root, positive sway makes the root oscillate farther, the motion repeats deterministically with continuous in-range posture, and a seated entry is refused on the base axis.
