# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.enGarde

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a low resting guard with the point at the opponent and a support grip through the blade guard declaration; the compiler solves the guard pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeGuard, which selects cited BLADE_GUARDS data and literal default duration one with proportional arm targets, without solving the blade.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.enGarde` keeps its promise: Composes a low resting guard with the point at the opponent and a support grip through the blade guard declaration; the compiler solves the guard pose. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
