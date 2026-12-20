# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `press`, `break` and `risen` phases through `rangedPlay` moving the held crossbow stock from `goal` through authored `recoil` back to `goal`, preserving trigger-hand carry and optionally launching the `bolt` along `nock`-to-`tip` at `break`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takes `press`, `rise`, `recover`, `goal`, `recoil` and optional `bolt` and `speed` directly as declaration inputs without hardcoding recoil angles, timing constants or bolt dynamics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `aim and shoot keep the trigger hand on the stock through recoil` in `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` compiles `AutoMovieMotionHumanCrossbow.shoot` after `aim` through `AutoMovieCompiler` and checks `aimed < break < risen` plus sustained right-hand contact on the crossbow at `risen`.
