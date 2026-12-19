# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.feint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the delivery and shown phase sequence declaring a range length from the delivery and share; the compiler evaluates the clock.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes two fixed phases sharing a literal range constructed from props.delivery and props.share, without timing or pose computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.feint: Returns the delivery and shown phase sequence declaring a range length from the delivery and share; the compiler evaluates the clock. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("weapon feint declares delivery then shown phases with the authored share") exercises `AutoMovieMotionHumanWeapon.feint` directly and asserts that weapon feint declares delivery then shown phases with the authored share.
