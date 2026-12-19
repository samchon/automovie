# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanFencing.thrust, constructing no knife motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMelee.knifeStab` keeps its promise: Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
