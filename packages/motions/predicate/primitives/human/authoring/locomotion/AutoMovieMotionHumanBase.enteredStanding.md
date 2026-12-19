# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.enteredStanding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that keeps the entered posture of a standing or may-land-standing body, with optional entry props and arm bearings, returning an enteredStanding part declaration for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal enteredStanding operation from its props or empty default and calls no helper or stance computation; the compiler supplies the entered body state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.enteredStanding declares: It declares a base that keeps the entered posture of a standing or may-land-standing body, with optional entry props and arm bearings, returning an enteredStanding part declaration for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
