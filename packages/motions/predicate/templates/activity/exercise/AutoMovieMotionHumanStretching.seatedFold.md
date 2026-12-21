# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Fold the pelvis, spine and chest forward on the seat and both heels.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compiler fits the specified bends and straight knees to the entered supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.test.ts` ("the seated fold lowers the head and keeps the seat and both heels supported") compiles and inspects `seatedFold` through the public SDK. On HEAD, it fails with `motion.fit` joint-range refusals on `leftLeg.leftUpperLeg.twist` (135 degrees) and `leftLeg.leftFoot.twist` (180 degrees).
