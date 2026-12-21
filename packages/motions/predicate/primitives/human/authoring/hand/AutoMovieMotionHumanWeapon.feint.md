# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.feint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the delivery and shown phase sequence declaring a range length from the delivery and share; the compiler evaluates the clock.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes two fixed phases sharing a literal range constructed from props.delivery and props.share, without timing or pose computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("feint shows the blow for its share of a full delivery's time, short of the partner, and withdraws it to where it started, for any body and share") plays feints at distinct shares on both `m-average` and `f-small` pairs, checking shortened duration, non-contact clearance, withdrawal and motion bounds. The test passes on HEAD.
