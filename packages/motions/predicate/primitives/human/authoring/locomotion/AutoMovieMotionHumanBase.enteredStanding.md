# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.enteredStanding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that keeps the entered posture of a standing or may-land-standing body, with optional entry props and arm bearings, returning an enteredStanding part declaration for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal enteredStanding operation from its props or empty default and calls no helper or stance computation; the compiler supplies the entered body state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.enteredStanding declares: It declares a base that keeps the entered posture of a standing or may-land-standing body, with optional entry props and arm bearings, returning an enteredStanding part declaration for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("enteredStanding admits standing or airborne entries, refuses seated, and releases the named arm bearing") verifies AutoMovieMotionHumanBase.enteredStanding through AutoMovieMotionCompiler.human: standing and airborne entries hold the entered posture with continuous in-range motion and deterministic repetition, a seated entry is refused on the base axis, and releaseArm removes the named hand support.
