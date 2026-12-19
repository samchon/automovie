# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.12, 0.08 and 0.25 phases, pose goal stages from CROSSBOW_POSES aim and recoil on the sight line, plus carry and optional loose effects, without computing recoil dynamics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCrossbow.shoot` keeps its promise: Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure. The SDK test coverage in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-shoot) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
