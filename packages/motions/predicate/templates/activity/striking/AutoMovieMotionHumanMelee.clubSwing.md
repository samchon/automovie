# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a level club swing from the club-hand side through Fencing.cut with strike tip and edge; the compiler solves the swing and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal edge strike, from forehand and tip strike overrides over the authored params and forwards to Fencing.cut, without computing the club trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMelee.clubSwing` keeps its promise: Composes a level club swing from the club-hand side through Fencing.cut with strike tip and edge; the compiler solves the swing and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
