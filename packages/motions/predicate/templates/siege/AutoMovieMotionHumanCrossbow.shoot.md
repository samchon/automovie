# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.12, 0.08 and 0.25 phases, pose goal stages from CROSSBOW_POSES aim and recoil on the sight line, plus carry and optional loose effects, without computing recoil dynamics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.shoot: Composes press, break and risen phases with a stock kick and return and optional bolt loose; the compiler solves the firing stance and bolt departure. It promises a trigger break on the line of aim followed by the stock's kick, with the shooting hand keeping the crossbow. The feature case `crossbow-shoot` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` picks the stock bow up by its `grip`, aims and shoots, and requires the aim's `aimed`, then the shot's `break`, then `risen`, and the right hand in contact with the crossbow at `risen`.
