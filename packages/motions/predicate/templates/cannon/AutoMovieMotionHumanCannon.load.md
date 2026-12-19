# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the held charge's placement into the gun's muzzle socket and release through the handling template; the compiler solves the approach, mate and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs the authored gun, charge, optional via and hand fields into a literal socket putDown request with default muzzle point, without placing the charge.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.load: Composes the held charge's placement into the gun's muzzle socket and release through the handling template; the compiler solves the approach, mate and release. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("cannon-load") exercises `AutoMovieMotionHumanCannon.load` through the compiled cannon feature case.
