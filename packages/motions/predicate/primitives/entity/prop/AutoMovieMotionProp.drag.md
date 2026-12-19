# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a drawn movement declaring a wheel-less load dragged behind a moving entity; the compiler solves the dragging motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored drawn props into a literal drawn movement record, computing no path or ground contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.drag` keeps its promise: Returns a drawn movement declaring a wheel-less load dragged behind a moving entity; the compiler solves the dragging motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
