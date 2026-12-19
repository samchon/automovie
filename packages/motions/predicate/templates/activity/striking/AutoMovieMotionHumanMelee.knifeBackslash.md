# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeBackslash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a backhand knife slash from the off side through Fencing.cut; the compiler solves the reverse edge path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal from backhand override to the authored params and forwards to Fencing.cut, without computing the slash path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMelee.knifeBackslash` keeps its promise: Composes a backhand knife slash from the off side through Fencing.cut; the compiler solves the reverse edge path and contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
