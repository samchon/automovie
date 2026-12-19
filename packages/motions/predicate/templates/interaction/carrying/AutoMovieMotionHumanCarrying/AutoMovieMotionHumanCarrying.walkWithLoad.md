# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a load-carrying walk by declaring a `travel` base, load-dependent custody, arm or push operations and a balance lean-into term over split lift and held phases.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanLoadedWalk.ts#prepareHumanLoadedWalk`, which selects the authored hold kind and builds literal travel, reach, custody share/push, lean and phase declarations bound to the precompiled `LOADED_WALK` template. The Motion compiler computes the walk, lean and load motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.walkWithLoad promises a walk toward the authored point with the load kept in the authored hold, whatever load share is stated. The feature cases `carry-walk-with-load-mass-omitted`, `carry-walk-with-load-mass-stated` (`load: 0.1`) and `carry-walk-with-load-heaviest` (`load: 0.25`) in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` carry a side-handled box in both hands (`kind: "twoHands"`) toward a point 1.5 m ahead, and each requires the hips to travel at least 0.75 m from the film's start to its end and both hands still gripping the box at the end.
