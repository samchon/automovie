# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a straight two-handed lowering to an authored height and releases both hands at `arrive`, using the rigid two-hand carry template with its release flag set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove` with the local `atHeight` declaration and `release: true`, so the helper builds only a descending target and release interval declaration. The Motion compiler computes the prop and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.setDownTwoHand promises a held load lowered straight down until its origin stands at the authored height, where both hands let it go. The feature case `carry-set-down-two-hand` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` lowers a box staged 1 m high to 0.8 m over 1 s, and requires its left handle fallen 0.2 m at `arrive` and moved no farther across the floor than the site tolerance, and neither hand gripping the box at the film's end.
