# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select sitLong for lieDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to lieStill with kind set to "sitLong" to descend from standing into a long-leg seated hold. Computes no pelvis drop height, leg-extension angles or seat contact geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("each seated posture lowers the pelvis and holds it on the floor"). The test compiles `sitOnFloor(transfer)` and verifies pelvis height at `settled` is below `t = 0`, stays equal through `action.interval.end`, and records ground `seat` contact across the hold.
