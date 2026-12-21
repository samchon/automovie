# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.couple

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one role of a person borne on other performers as a bearPerson operation with the authored role, performers, keys, extra load and window, leaving the coupled carry placement to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal bearPerson record from props unchanged and calls no helper or person contact solver; the compiler handles the coupled bearing motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"bear, compress and couple declare bearing operations that admit in programs and refuse unbound preparation as service"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts` constructs `AutoMovieMotionHumanBearing.couple`, admits it through `AutoMovieCompiler.motion.program`, and exercises `motion.prepare`. The combined test currently fails on `couple` because `motion.prepare` returns a non-`service` error rather than a `service` finding.
