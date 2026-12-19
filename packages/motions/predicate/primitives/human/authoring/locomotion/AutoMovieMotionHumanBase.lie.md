# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that stays lying as entered on whichever side, returning the lie part declaration for the Motion compiler to keep.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal lie operation with no fields and calls no helper or body reader; the compiler holds the entered lying posture.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lie declares: It declares a base that stays lying as entered on whichever side, returning the lie part declaration for the Motion compiler to keep. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
