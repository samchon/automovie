# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.12, 0.08 and 0.25 phases, pose goal stages from CROSSBOW_POSES aim and recoil on the sight line, plus carry and optional loose effects, without computing recoil dynamics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.shoot: Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure. The concrete case `crossbow-shoot` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` exercises `AutoMovieMotionHumanCrossbow.shoot` through the public motion composition.
