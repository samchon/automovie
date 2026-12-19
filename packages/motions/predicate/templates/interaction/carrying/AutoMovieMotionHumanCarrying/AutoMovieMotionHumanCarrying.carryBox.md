# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a rigid box held in both hands by declaring a `stepLocomote` walk and a `custodyShare` prop path ending at the authored arrival pose, then binding to the rigid carry template with hand-following orientation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `type: "box"`; that helper only constructs the carry phases, walk operation, holder site data and arrival pose declarations. The Motion compiler fits the walk, prop path and both grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryBox promises a walk to the authored floor point with a box kept in both hands, the box reaching its authored arrival as the last foot lands. The feature case `carry-box` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` takes a side-handled box by both handles, carries it 1.5 m ahead to an upright arrival, and requires at `arrive` both hands still gripping the box, the root on the walk's floor point, and the box's left handle moved 1.5 m across the floor and no higher or lower, each within the site tolerance.
