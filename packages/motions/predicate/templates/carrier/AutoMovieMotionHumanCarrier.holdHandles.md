# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the underlying walk with bilateral grip windows and names the handle-on and handle-off events; the compiler solves both hand contacts over the walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Sets literal reach, held and let-go phases with held duration minus twice transition and creates two handleGrip declarations from authored names, without evaluating arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrier.holdHandles` keeps its promise: Combines the underlying walk with bilateral grip windows and names the handle-on and handle-off events; the compiler solves both hand contacts over the walk. The carrier support path is exercised by the car-entry SDK case `carrier-car-get-in` in `src/executable/cases/feature/carrierFeatures.ts`; this template has no dedicated case of its own yet.
