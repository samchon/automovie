# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeGuard, which selects cited BLADE_GUARDS data, a literal default duration of one second and proportional arm targets without solving the blade.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.guard: Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts. The public SDK test `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` ("guard -> balanceRecovery and guard -> perturb absorb keep raised weapon arms without attention-pose regression") exercises `AutoMovieMotionHumanFencing.guard` directly and asserts that guard -> balanceRecovery and guard -> perturb absorb keep raised weapon arms without attention-pose regression.
