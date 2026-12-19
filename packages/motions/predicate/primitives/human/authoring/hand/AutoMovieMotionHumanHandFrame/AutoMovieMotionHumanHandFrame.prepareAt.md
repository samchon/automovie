# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a displayed hand surface to a performance's displayed bones through the Motion body compiler's `displayed` query and returns the film-second reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls only `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` with the literal `displayed` query and applies the returned reader to the performance. The body service resolves bones and projects the surface; this primitive holds no geometry or pose calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHandFrame.prepareAt` keeps its promise: Motion primitive. It binds a displayed hand surface to a performance's displayed bones through the Motion body compiler's `displayed` query and returns the film-second reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
