# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing an entity and declaring authored joint tracks on its links; the compiler drives the joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps each authored prop track into a literal track travel record by spreading its fields, without sampling or ordering motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.articulate` keeps its promise: Returns an entity movement placing an entity and declaring authored joint tracks on its links; the compiler drives the joints. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
