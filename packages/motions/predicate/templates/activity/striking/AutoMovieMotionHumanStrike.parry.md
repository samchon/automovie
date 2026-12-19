# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeParry, which writes literal forte and foible shares, meeting between-blade or drill targets and facing vectors from the opening, without solving blade motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.parry` keeps its promise: Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
