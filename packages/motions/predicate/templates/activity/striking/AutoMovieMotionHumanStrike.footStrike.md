# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playFootStrike, which writes literal spin-turn table values, a leg-length launch apex, range phases and sole or heel point selection from technique and flags, without solving the kick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.footStrike` keeps its promise: Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
