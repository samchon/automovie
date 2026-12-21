# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the strike part declaration carrying the authored props; the compiler plans the blow and its contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal strike object from its props with no helper call, pose read, loop or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("strike lands the fist on the partner's sternum at its contact, or passes it by the stated clearance on a miss, for any body") plays contact and miss strikes on both `m-average` and `f-small` pairs, checking contact timing, clearance on a miss, motion bounds and repeatability. The test passes on HEAD.
