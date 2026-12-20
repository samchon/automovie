# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `press`, `break`, `launch` and `risen` phases through `rangedPlay`, holding the pistol sight line through lock time, pitching through `recoil` and back to `goal`, preserving carry custody and optionally launching `shot.prop` from `muzzle` at `launch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Binds authored `press`, `rise`, `recover`, `goal`, `recoil` and optional `shot` parameters (with zero lock time when absent) into pure reach, carry and loose declarations without computing recoil impulses or ballistics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `fire breaks before launch and recoil and retains the shooting grip` in `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` compiles `AutoMovieMotionHumanFirearm.fire` through `AutoMovieCompiler` and checks `break < launch < risen`, decisive `break` and sustained right-hand grip.
