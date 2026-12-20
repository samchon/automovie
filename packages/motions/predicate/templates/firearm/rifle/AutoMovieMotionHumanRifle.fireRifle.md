# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `press`, `break`, `launch`, `risen` and `recovered` phases through `wield` with optional `Custody.loose` at `launch` and an optional `instead` misfire binding that replaces the entire discharge and launch when the compiler-evaluated `outcome` triggers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Consumes authored `press`, `rise`, `recover`, `hold`, `yaw`, `goal`, `recoil`, optional `foreEnd` site, `shot` and `outcome` chance without drawing randomness locally or calculating recoil trajectories.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime cases `fireRifle and misfireRifle keep both hands on the shouldered rifle` and `prepareVolleyTrack synchronizes line orders and draws only the named misfire` in `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` compile `AutoMovieMotionHumanRifle.fireRifle` through `AutoMovieCompiler` and check `presented < break < risen`, retained left-hand grip and drawn misfire replacement.
