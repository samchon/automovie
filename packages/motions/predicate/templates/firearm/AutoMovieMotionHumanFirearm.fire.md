# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes trigger press, break or launch, muzzle rise and return with sight-line arm stages and optional round release; the compiler solves the shot and recoil motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.1 press, 0.07 and 0.25 rise phases, pose goal stages from FIREARM_POSES and a mouth-line loose effect, choosing launch timing from the authored lock, without recoil physics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.fire: Composes trigger press, break or launch, muzzle rise and return with sight-line arm stages and optional round release; the compiler solves the shot and recoil motion. The public SDK test `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` ("firearm fire prepares the shot break and muzzle rise") exercises `AutoMovieMotionHumanFirearm.fire` directly and asserts that firearm fire prepares the shot break and muzzle rise.
