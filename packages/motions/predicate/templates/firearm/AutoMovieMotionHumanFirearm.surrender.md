# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares `raise` and `surrendered` phases over the entered base with paired left and right flat-hand `Reach.arm` touch goals targeting each side's `behindHead` place through `end`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes only the authored `raise` and `hold` durations into the fixed `surrendered` hold and symbolic `behindHead` place targets; the compiler solves both arm paths and head contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `surrender keeps both palms behind the head through the hold` in `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` compiles `AutoMovieMotionHumanFirearm.surrender` through `AutoMovieCompiler` and checks decisive `surrendered` plus sustained `leftHand` and `rightHand` contacts until film end.
