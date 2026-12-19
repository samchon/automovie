# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a straight two-handed lift by constructing a proportional Y frame target from the authored height and binding it to the rigid two-hand carry template over the given seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove` with the local `atHeight` frame declaration (a `proportional` target whose Y comes from a world offset at the authored height). The template only assembles declaration data; the Motion compiler solves the lift and grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.liftTwoHand promises a held load raised straight up until its origin stands at the authored height, with both hands keeping it at `arrive`. The feature case `carry-lift-two-hand` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` lifts a box staged 1 m high to 1.2 m over 1 s, and requires at `arrive` both hands still gripping it and its left handle risen 0.2 m and moved no farther across the floor than the site tolerance.
