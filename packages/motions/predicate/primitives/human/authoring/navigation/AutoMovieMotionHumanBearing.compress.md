# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.compress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares chest compression under a pressing contact and its recoil as a bearingCompress operation with the authored chest site, contact, depth and window, leaving the yielding pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal bearingCompress declaration with props unchanged and calls no helper; all deformation and recoil timing is compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBearing.compress declares: It declares chest compression under a pressing contact and its recoil as a bearingCompress operation with the authored chest site, contact, depth and window, leaving the yielding pose to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts ("compress yields the chest over its window and refuses invalid depths") verifies AutoMovieMotionHumanBearing.compress through AutoMovieMotionCompiler.human: the authored chest site, pressing contact and positive depth compile to a chest compression track, while zero depth is refused on the depth parameter axis and excessive depth on the depth reach axis.
