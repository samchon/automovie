# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `aim` and `presented` phases through `rangedPlay` and `wield`, shouldering the rifle's `butt`-to-`muzzle` axis onto `goal` with trunk `yaw` and either continuing support carry via `holdsProp` or gripping the explicit `foreEnd` site at `presented`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards authored `goal`, `yaw`, `raise`, `hold` and optional `foreEnd` site id into pure trunk, reach, carry and grip declarations without hardcoded drill poses or nearest-point calculations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `makeReady and presentRifle grip the explicit fore-end site without nearest` in `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` compiles `AutoMovieMotionHumanRifle.presentRifle` through `AutoMovieCompiler` and verifies left-hand grip contact and `gripLeft`-to-`foreEnd` alignment at `presented` plus explicit `foreEnd` site override.
