# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `raise` and `ready` phases through `rangedPlay` and `wield`, turning the trunk by `yaw`, aligning the rifle's `butt`-to-`muzzle` bore axis to `goal`, keeping shooting-hand carry and retaining or taking the support hand on the explicit `foreEnd` site.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Uses authored `goal`, `yaw`, `raise`, `hold` and optional `foreEnd` site with symbolic `dominant` and `holdsProp` selection, avoiding unsupported `nearest` grip searches and computing no shoulder pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `makeReady and presentRifle grip the explicit fore-end site without nearest` in `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` checks that `AutoMovieMotionHumanRifle.makeReady` targets the explicit `foreEnd` site with no `along: "nearest"` option.
