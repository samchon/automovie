# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the underlying walk with bilateral grip windows and names the handle-on and handle-off events; the compiler solves both hand contacts over the walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sets literal reach, held and let-go phases with held duration minus twice transition and creates two handleGrip declarations from authored names, without evaluating arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrier.holdHandles: Combines the underlying walk with bilateral grip windows and names the handle-on and handle-off events; the compiler solves both hand contacts over the walk. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier holdHandles refuses an unstaged carrier") exercises `AutoMovieMotionHumanCarrier.holdHandles` directly and asserts that carrier holdHandles refuses an unstaged carrier.
