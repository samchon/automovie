# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.enteredStanding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that keeps the entered posture of a standing or may-land-standing body, with optional entry props and arm bearings, returning an enteredStanding part declaration for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal enteredStanding operation from its props or empty default and calls no helper or stance computation; the compiler supplies the entered body state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"entered, enteredStanding and stand hold the standing root and enforce entry base requirements"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` plays `AutoMovieMotionHumanBase.enteredStanding` through `AutoMovieCompiler.motion.prepare`, verifying the standing root hold and entry-base refusal checks.
