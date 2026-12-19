# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes trigger press, break or launch, muzzle rise and return with sight-line arm stages and optional round release; the compiler solves the shot and recoil motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.1 press, 0.07 and 0.25 rise phases, pose goal stages from FIREARM_POSES and a mouth-line loose effect, choosing launch timing from the authored lock, without recoil physics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.fire: Composes trigger press, break or launch, muzzle rise and return with sight-line arm stages and optional round release; the compiler solves the shot and recoil motion. It promises a trigger break followed by the muzzle's rise, with the gun kept in hand. The feature case `firearm-fire` in `packages/motions/src/executable/cases/feature/firearmFeatures.ts` fires a pistol held by its grip in the right hand at a mark 5 m ahead, and requires `break` before `risen` and the right hand gripping the gun at `risen`.
