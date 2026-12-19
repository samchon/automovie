# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.compress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares chest compression under a pressing contact and its recoil as a bearingCompress operation with the authored chest site, contact, depth and window, leaving the yielding pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal bearingCompress declaration with props unchanged and calls no helper; all deformation and recoil timing is compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBearing.compress declares: It declares chest compression under a pressing contact and its recoil as a bearingCompress operation with the authored chest site, contact, depth and window, leaving the yielding pose to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
