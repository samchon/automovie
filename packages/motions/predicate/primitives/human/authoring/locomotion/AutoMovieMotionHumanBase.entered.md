# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.entered

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that keeps the entered posture and supports, carrying optional entry requirements and arms whose bearings another part takes over, and returns an entered part declaration for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal entered operation with the supplied props or an empty default and calls no helper; the compiler reads and preserves the entered base.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"entered, enteredStanding and stand hold the standing root and enforce entry base requirements"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` plays `AutoMovieMotionHumanBase.entered` through `AutoMovieCompiler.motion.prepare`, verifying the standing root hold and entry-base refusal checks.
