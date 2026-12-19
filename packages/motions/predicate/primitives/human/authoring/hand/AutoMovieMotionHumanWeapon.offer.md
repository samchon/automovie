# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.offer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal offerLimb object by forwarding props, with no pose read, helper call or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanWeapon.offer` keeps its promise: Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body. No dedicated valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
