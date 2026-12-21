# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitCrossLegged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select sitCrossed for lieDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to lieStill with kind set to "sitCrossed" to descend from standing into a cross-legged seated hold. Computes no hip external-rotation angles, ankle-crossing offsets or pelvis height.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("each seated posture lowers the pelvis and holds it on the floor"). The test compiles `sitCrossLegged(transfer)` and checks that the cross-legged descent lowers seat height below standing, holds constant until `action.interval.end`, and maintains ground `seat` contact from `settled` to the end.
