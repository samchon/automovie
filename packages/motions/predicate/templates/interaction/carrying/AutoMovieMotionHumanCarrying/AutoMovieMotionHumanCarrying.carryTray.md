# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryTray

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a level tray held in both hands by declaring the same `stepLocomote` walk and `custodyShare` path, orienting the prop upright through the rigid carry template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `type: "tray"`; the helper only builds fixed phase, walk, holder and arrival declarations. The Motion compiler solves the walking and both grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.carryTray` keeps its promise: Motion template. It composes a walk with a level tray held in both hands by declaring the same `stepLocomote` walk and `custodyShare` path, orienting the prop upright through the rigid carry template. The SDK test coverage in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-tray) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
