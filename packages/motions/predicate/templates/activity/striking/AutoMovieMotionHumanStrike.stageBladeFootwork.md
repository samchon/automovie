# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stageBladeFootwork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the staged step shuffle and forward spine pose over five share phases on the authored action clock; the compiler solves the footwork and trunk follow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeFootwork, which selects cited step shares, travel, follow and duration data, builds literal scaled phase parts and shuffle targets without computing steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.stageBladeFootwork` keeps its promise: Composes the staged step shuffle and forward spine pose over five share phases on the authored action clock; the compiler solves the footwork and trunk follow. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
