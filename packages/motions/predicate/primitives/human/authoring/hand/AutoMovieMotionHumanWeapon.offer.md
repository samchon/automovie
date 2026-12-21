# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.offer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal offerLimb object by forwarding props, with no pose read, helper call or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("offer stops a hand driven into the partner where it first meets the chest, the hand no further in, for any body") plays a driven palm against an offered arm on both `m-average` and `f-small` pairs, verifying sternum contact at `press` without penetrating the chest and within motion bounds. The test passes on HEAD.
