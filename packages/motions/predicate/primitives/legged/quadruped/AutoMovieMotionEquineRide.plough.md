# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.plough

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Name the share, handle and furrow intervals on the drawn model.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.plough` returns a `drawn` movement literal with `coupling: 'coupling'`, `rests: ['share', 'rightHandle']` and each furrow mapped to `site: 'share'` and `entry: 2 * 0.3048`; draught line geometry and soil entry curves are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride plough declares its furrows as drawn work` in `AutoMovieMotionEquineRide.test.ts` constructs `plough` on a synthetic plough rig and horse leader, asserting `type === 'drawn'`, one work entry and `entry === 2 * 0.3048`.
