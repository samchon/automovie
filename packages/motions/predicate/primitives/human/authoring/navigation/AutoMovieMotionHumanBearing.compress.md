# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.compress

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares chest compression under a pressing contact and its recoil as a bearingCompress operation with the authored chest site, contact, depth and window, leaving the yielding pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal bearingCompress declaration with props unchanged and calls no helper; all deformation and recoil timing is compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"bear, compress and couple declare bearing operations that admit in programs and refuse unbound preparation as service"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts` constructs `AutoMovieMotionHumanBearing.compress`, admits it through `AutoMovieCompiler.motion.program`, and exercises `motion.prepare`. The combined test currently fails on `couple` because `motion.prepare` returns a non-`service` error rather than a `service` finding.
