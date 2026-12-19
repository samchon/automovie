# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a load-carrying walk by declaring a `travel` base, load-dependent custody, arm or push operations and a balance lean-into term over split lift and held phases.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanLoadedWalk.ts#prepareHumanLoadedWalk`, which selects the authored hold kind and builds literal travel, reach, custody share/push, lean and phase declarations bound to the precompiled `LOADED_WALK` template. The Motion compiler computes the walk, lean and load motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.walkWithLoad` keeps its promise: Motion template. It composes a load-carrying walk by declaring a `travel` base, load-dependent custody, arm or push operations and a balance lean-into term over split lift and held phases. The SDK test coverage in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-set-down-two-hand) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
