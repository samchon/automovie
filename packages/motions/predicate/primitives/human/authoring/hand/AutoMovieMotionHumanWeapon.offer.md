# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.offer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal offerLimb object by forwarding props, with no pose read, helper call or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.offer: Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("weapon offer keeps the offered limb and interval") exercises `AutoMovieMotionHumanWeapon.offer` directly and asserts that weapon offer keeps the offered limb and interval.
