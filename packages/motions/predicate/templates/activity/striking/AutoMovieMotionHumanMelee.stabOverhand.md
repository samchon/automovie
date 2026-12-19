# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip; the compiler solves the downward point path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal edge point, tip point and from above overrides onto the authored params and calls Fencing.cut, computing no stab trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMelee.stabOverhand` keeps its promise: Composes an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip; the compiler solves the downward point path. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-guard-low-then-high) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
