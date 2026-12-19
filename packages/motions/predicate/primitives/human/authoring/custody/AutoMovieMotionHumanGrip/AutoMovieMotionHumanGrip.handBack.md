# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `handBack` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("handBack lays the back of either open hand on the named own region ...") plays the right hand on the lower back and the left hand on the left hip, for the `m-average` and `f-small` bodies. It checks that the back of the hand lies flat on the region from the `grip` event to the `release` event, that the body keeps every motion bound and that two plays give the same poses. It also checks that a turn of 30 or -45 degrees turns the resting hand by that angle, and the refusal of a leaving before the arrival. The test fails until #5397 is resolved. On HEAD:

- the hand on the hip lies 45 degrees from flat;
- the hand on the lower back misses it by 48 to 53 mm;
- both hands pass into the hips;
- a -45 degree turn turns the hand by 12.5 degrees;
- the leaving is refused on `operands[0].props.stages` rather than on `operands[0].props.release`.
