# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing an entity and declaring authored joint tracks on its links; the compiler drives the joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps each authored prop track into a literal track travel record by spreading its fields, without sampling or ordering motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.articulate: Returns an entity movement placing an entity and declaring authored joint tracks on its links; the compiler drives the joints. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.test.ts` ("wallBreak breaks the wall where the projectile lands") exercises `AutoMovieMotionProp.articulate` directly and asserts that wallBreak breaks the wall where the projectile lands.
