# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a drawn movement declaring a wheel-less load dragged behind a moving entity; the compiler solves the dragging motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored drawn props into a literal drawn movement record, computing no path or ground contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.drag: Returns a drawn movement declaring a wheel-less load dragged behind a moving entity; the compiler solves the dragging motion. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("drag trails a ground load behind its moving leader") exercises `AutoMovieMotionProp.drag` directly and asserts that drag trails a ground load behind its moving leader.
