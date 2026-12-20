# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an entered-posture overlay on `aim`, `release` and `followThrough` phases with side-on trunk alignment, sight gaze, bow aim, drawing-hand follow-through reach, `Custody.loose` launching the arrow along `nock`-to-`tip`, a `drive` returning the bow `string` to `rest` and a flat hand shape.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes authored `delay`, `release`, `followThrough`, `speed` and `line` directly into fixed phase lengths, proportional follow-through targets, custody launch and string-return keys without computing projectile trajectories or string dynamics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `loose releases the arrow while the bow hand keeps the bow` in `packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.test.ts` compiles `AutoMovieMotionHumanArchery.loose` through `AutoMovieCompiler` and checks `drawn <= release < followThrough`, cleared right-hand arrow grip and retained left-hand bow grip at `followThrough`.
