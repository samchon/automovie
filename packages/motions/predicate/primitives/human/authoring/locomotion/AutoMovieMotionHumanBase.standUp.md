# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares standing up from a fixed seat over the feet while keeping heading as a standUp operation with authored instants and hand pushes for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal standUp declaration carrying the caller's props unchanged and calls no helper or rise calculation; the compiler solves the rise.
