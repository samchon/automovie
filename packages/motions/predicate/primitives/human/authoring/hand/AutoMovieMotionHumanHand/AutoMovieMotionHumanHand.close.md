# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares fingers closing on a site, holding and opening with `gripClosed` and `gripOpen` events; the Motion compiler fits the digits and reports the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only creates the `handClose` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.close closes the fingers on a site, holds them there and opens them, publishing `gripClosed` and `gripOpen`. The public SDK test "close closes the hand on the hammer's grip from its closing instant until it opens, the arm bringing it there, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small`. A fixed `AutoMovieArchetypeHammer` lies on its side 0.25 m to the right and 0.3 m ahead at 0.9 m, its handle toward the performer. On phases `reach` 0.8 s, `grasp` 0.6 s and `letGo` 0.6 s, a `Reach.arm` brings the right hand's `grip` surface onto the hammer's `grip` from `grasp` to `letGo`, and `close` closes the right hand on that site from `grasp` to `letGo`, open from `reach`.

The test requires:

- `grasp`, `gripClosed` and `gripOpen` come in that order;
- a right-hand `grip` contact on the hammer is open from `grasp` to `letGo`;
- no right-hand contact on the hammer is open at the end of the film.

At HEAD both bodies fail only on the contact: no right-hand grip window on the hammer is published at `grasp` (0.800 s). This is the open #5452.

The test does not measure each digit's closure on the handle, the left hand, a site on another body, or the grip's force.
