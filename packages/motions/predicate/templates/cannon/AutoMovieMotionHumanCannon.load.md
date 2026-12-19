# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the held charge's placement into the gun's muzzle socket and release through the handling template; the compiler solves the approach, mate and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs the authored gun, charge, optional via and hand fields into a literal socket putDown request with default muzzle point, without placing the charge.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.load` keeps its promise: Composes the held charge's placement into the gun's muzzle socket and release through the handling template; the compiler solves the approach, mate and release. The SDK case `cannon-load` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercises the held charge placing into the muzzle and release order, the hand opening by the film end and the shared motion bounds of joint limits, clearance, continuity and determinism.
