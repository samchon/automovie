# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a hand surface to resolved world bones through the Motion body compiler's `resolved` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOf.ts#prepareHumanHandFrameOf`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` with the literal `resolved` query and applies that service reader to `body`. The compiler service checks bone slots and projects the surface; the primitive computes nothing.
