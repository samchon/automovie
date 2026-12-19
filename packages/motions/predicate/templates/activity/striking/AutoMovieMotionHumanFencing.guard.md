# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeGuard, which selects cited BLADE_GUARDS data, a literal default duration of one second and proportional arm targets without solving the blade.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.guard: Composes the named sword guard with an arm reach to the guard place and a support grip; the compiler solves the blade pose and contacts. The feature case `weapon-guard-low-then-high` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` takes the low guard for 1 s and then the high guard with a sword in the right hand, and requires the low guard before the high one, the sword's point higher at the high guard's `stroke` than at the low one's, and the hand still gripping the sword in the high guard.
