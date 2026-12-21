# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `gripDrive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("drive moves the gripping hand or the fingertip with the mechanism by the stated travel between drive and driven, for any body") plays sliding a jointed frame and pressing a button for `m-average` and `f-small`. On HEAD, the test fails with `motion.fit` joint-range refusals on `rightArm.rightLowerArm.twist` (29.22 degrees) and `rightArm.rightHand.abduction` (18.71 degrees) at 0.5 s.
