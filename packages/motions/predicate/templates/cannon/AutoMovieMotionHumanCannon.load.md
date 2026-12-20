# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the charge placement into the gun's `muzzle` socket via `AutoMovieMotionHumanHandling.putDown` and aliases `placed` to `ready` and `release` to `relax` so crew schedules and solo checks read the same clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Binds the authored gun, charge, hand, optional socket, via and releaseSeconds into a socket `putDown` declaration and timing alias map; the compiler owns placement fitting, custody release and approach duration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `cannon-load` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compiles `AutoMovieMotionHumanCannon.load` through `AutoMovieCompiler` and checks `placed` before `release`, their `ready` and `relax` aliases, active grip at `placed`, and released custody by film end.
