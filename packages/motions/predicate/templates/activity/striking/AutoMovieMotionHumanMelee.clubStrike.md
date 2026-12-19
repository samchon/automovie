# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overhead club strike through Fencing.cut with strike tip and edge; the compiler solves the downward swing and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal edge strike, from above and tip strike overrides onto the authored params and calls Fencing.cut, deriving no overhead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMelee.clubStrike` keeps its promise: Composes an overhead club strike through Fencing.cut with strike tip and edge; the compiler solves the downward swing and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
