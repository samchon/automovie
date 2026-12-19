# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeTaken, which writes literal between-site targets and effector shares from the parry params and until clock, without computing blade position.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.taken` keeps its promise: Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
