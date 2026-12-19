# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.offer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the offerLimb part declaration from its props; the compiler handles where the limb stops on another body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal offerLimb object by forwarding props, with no pose read, helper call or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.offer stops a limb driven into another body where it first meets it. The public SDK test "offer stops a hand driven into the partner where it first meets the chest, the hand no further in, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts`, plays `m-average` and `f-small` pairs. Performer `b` stands 0.6 m ahead of `a`, facing it. On phases `reach`, `press` and `release`, 0.6 s each, `a` reaches its left palm, with a `contact` alignment, to a goal 10 cm inside `b`'s chest along the sternum's inward normal from `press` to `release`, and offers its left arm from `reach` to `release`.

The test requires `a`'s left palm to meet `b`'s sternum at `press`. Without the offered limb's stop, the palm would end 10 cm inside the chest.

At HEAD the case fails for both bodies:

- the arm's path passes through `b`, with the middle finger 48.6 mm (`f-small`, at 0.50 s) and 65.5 mm (`m-average`, at 0.38 s) in `b`'s spine;
- at `press` the palm is 147.7 mm (`f-small`) and 188.2 mm (`m-average`) off the sternum;
- for `f-small`, the left upper arm turns 90 degrees in one frame at 1.69 s.

This is the open #5460.

The test does not measure an offered limb other than the arm, a stop on a moving body, or a hand released from the stop.
