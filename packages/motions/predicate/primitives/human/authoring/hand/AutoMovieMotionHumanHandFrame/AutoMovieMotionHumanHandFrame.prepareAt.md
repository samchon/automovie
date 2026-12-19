# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a displayed hand surface to a performance's displayed bones through the Motion body compiler's `displayed` query and returns the film-second reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls only `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` with the literal `displayed` query and applies the returned reader to the performance. The body service resolves bones and projects the surface; this primitive holds no geometry or pose calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHandFrame.prepareAt: Motion primitive. It binds a displayed hand surface to a performance's displayed bones through the Motion body compiler's `displayed` query and returns the film-second reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.test.ts` ("handFrame prepareAt reads the right palm frame from the displayed performer") exercises `AutoMovieMotionHumanHandFrame.prepareAt` directly and asserts that handFrame prepareAt reads the right palm frame from the displayed performer.
