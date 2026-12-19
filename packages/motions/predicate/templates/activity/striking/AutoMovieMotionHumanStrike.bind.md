# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds literal hold one to the authored parry params and forwards to playBladeParry, deriving no blade displacement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.bind` keeps its promise: Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
