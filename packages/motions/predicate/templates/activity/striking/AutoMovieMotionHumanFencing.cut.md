# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults the authored from field to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without cutting motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFencing.cut` keeps its promise: Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact. The SDK cases in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
