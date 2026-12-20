# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `press`, `misfire` and `held` phases through `rangedPlay` and `wield`, dipping the rifle bore to `misfire.goal` at `misfire` and returning to `goal` while keeping both hands on the rifle and emitting no projectile launch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Binds authored `press`, `misfire.goal`, `misfire.recover`, `hold`, `goal`, `yaw` and optional `foreEnd` site into declaration nodes without computing cap failure rates or dip geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `fireRifle and misfireRifle keep both hands on the shouldered rifle` in `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` compiles `AutoMovieMotionHumanRifle.misfireRifle` after `presentRifle` through `AutoMovieCompiler` and verifies `presented < misfire` with retained left-hand support grip.
