# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to playBladeAttack, constructing no riposte trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.riposte` keeps its promise: Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
