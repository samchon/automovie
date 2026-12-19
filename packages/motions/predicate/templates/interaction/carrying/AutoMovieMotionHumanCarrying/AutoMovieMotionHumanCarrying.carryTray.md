# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryTray

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a level tray held in both hands by declaring the same `stepLocomote` walk and `custodyShare` path, orienting the prop upright through the rigid carry template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `type: "tray"`; the helper only builds fixed phase, walk, holder and arrival declarations. The Motion compiler solves the walking and both grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryTray promises a walk to the authored floor point with a tray kept level in both hands, the tray reaching its authored arrival as the last foot lands. The feature case `carry-tray` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` takes a serving tray by both end rims, carries it 1.5 m ahead to an upright arrival, and requires at `arrive` both hands still gripping the tray, the root on the walk's floor point, and the tray's left rim moved 1.5 m across the floor and no higher or lower, each within the site tolerance.
