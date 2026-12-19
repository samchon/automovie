# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a rigid box held in both hands by declaring a `stepLocomote` walk and a `custodyShare` prop path ending at the authored arrival pose, then binding to the rigid carry template with hand-following orientation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `type: "box"`; that helper only constructs the carry phases, walk operation, holder site data and arrival pose declarations. The Motion compiler fits the walk, prop path and both grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.carryBox` keeps its promise: Motion template. It composes a walk with a rigid box held in both hands by declaring a `stepLocomote` walk and a `custodyShare` prop path ending at the authored arrival pose, then binding to the rigid carry template with hand-following orientation. The SDK test coverage in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-box) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
