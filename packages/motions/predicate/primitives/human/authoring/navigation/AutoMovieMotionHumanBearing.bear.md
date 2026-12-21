# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body part bearing weight on a named surface over a window as a bearingBear operation carrying the authored part, surface, replaced supports and load for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body wraps the supplied props in the literal bearingBear record and performs no helper call or contact calculation; the compiler resolves the bearing point and support transition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"bear, compress and couple declare bearing operations that admit in programs and refuse unbound preparation as service"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts` constructs `AutoMovieMotionHumanBearing.bear`, admits it through `AutoMovieCompiler.motion.program`, and exercises `motion.prepare`. The combined test currently fails on `couple` because `motion.prepare` returns a non-`service` error rather than a `service` finding.
