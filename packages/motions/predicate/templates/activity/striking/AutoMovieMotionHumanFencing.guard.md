# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeGuard, which selects cited BLADE_GUARDS data, a literal default duration of one second and proportional arm targets without solving the blade.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFencing.guard` keeps its promise: Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) and `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` (guard -> balanceRecovery and guard -> perturb absorb keep raised weapon arms without attention-pose regression) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
