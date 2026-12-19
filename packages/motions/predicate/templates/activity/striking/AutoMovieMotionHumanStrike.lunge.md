# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal advance lunge override to the authored params and delegates to playBladeAttack, computing no lunge travel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.lunge` keeps its promise: Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
