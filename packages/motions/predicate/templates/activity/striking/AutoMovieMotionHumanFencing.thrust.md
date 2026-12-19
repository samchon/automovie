# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.thrust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the thrust phases with a point-first blade strike and optional support grip; the compiler solves the point path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeAttack, which writes literal windup tuck, thrust peak range and through vector from the authored attack params, without computing thrust motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFencing.thrust` keeps its promise: Composes the thrust phases with a point-first blade strike and optional support grip; the compiler solves the point path and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
