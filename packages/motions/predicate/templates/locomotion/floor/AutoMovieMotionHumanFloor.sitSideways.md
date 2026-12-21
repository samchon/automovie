# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select sitSide for lieDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to lieStill with kind set to "sitSide" to descend from standing into a side-folded seated hold. Computes no asymmetric hip-folding angles, lateral trunk lean or pelvis height.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("each seated posture lowers the pelvis and holds it on the floor"). The test compiles `sitSideways(transfer)` and checks that the side-sitting transfer drops seat height below standing, remains level to `action.interval.end`, and binds ground `seat` contact over the settled hold.
