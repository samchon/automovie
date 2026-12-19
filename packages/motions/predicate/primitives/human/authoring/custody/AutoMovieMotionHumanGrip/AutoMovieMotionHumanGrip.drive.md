# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `gripDrive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("drive moves the gripping hand or the fingertip with the mechanism ...") plays either hand sliding a frame by 0.1 m or 0.2 m with its grip and pressing a button by 0.02 m with its index tip, for the `m-average` and `f-small` bodies. It checks that the effector is on the target at the `drive` event, that it travels the stated distance from `drive` to `driven`, that the body keeps every motion bound and that two plays give the same poses. It also checks the refusal of a slide to its stop on a frame that no joint carries. The test fails until #5397 is resolved. On HEAD, most cases break the motion bounds:

- the fingers jump more than 0.5 m in one frame;
- the forearm turns about 114 degrees;
- the forearm passes into the spine;
- the long right-hand slide on `f-small` travels 0.182 m instead of 0.2 m.
