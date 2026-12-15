# Work-count tests

Use the [unit test rules](../../.agents/skills/development/testing/unit.md) to catch repeated work in one package. Change only unit tests. Report production defects to the owner.

## Design the guard

1. Name the operation, its inputs and its consumer. State which regression would fail, such as rebuilding an invariant per sample or scanning unrelated items. Check existing coverage first.
2. Use a small typed fixture. Wrap an existing reader, callback or input getter, forwarding arguments and results unchanged. Count the operation where it happens. Keep reference work outside the counter. If a getter only sees a snapshot, report the hidden work and the source path. Avoid global patches and production hooks.
3. Derive the bound from the contract. Separate preparation, each sample and invalidation. Require exact counts for required work and upper bounds where less work is valid. Vary one dimension at a time, such as adding irrelevant candidates while holding selected results fixed. A count copied from one run can preserve waste. Finite samples cannot prove asymptotic complexity.
4. Check values against a formula or independent reference, including ordering, ties, warnings and refusal where applicable. Include a positive control that needs the work and a bypass that needs none when supported. Preserve tolerances and existing cases.
5. Repeat, reverse, shuffle and interleave reads. Require zero repeated invariant preparation. Change a real dependency and check a distinct result. Follow the mutation contract. For snapshots, verify isolation and prepare anew with changed input. For live data, verify invalidation. Confirm that extra work and stale output would each fail an assertion.

## Follow the returned function

Trace every factory through nested returns to the final function or method on the returned object. Call it with its real receiver. For each stage, list which inputs are already fixed. Count their preparation when the stage runs, then require zero additional preparations on every later call, including the first sample if all inputs were fixed earlier. For a genuinely lazy branch, count one setup on first demand and zero repeats for that dependency. Bound legitimate per-call work separately.

For example, reading a table once can hide rebuilding an index from captured rows on every call. Count key reads on the rows used to build the index or a typed index builder already supplied by the caller. Exclude legitimate lookups. If both share a reader, derive a bound for lookups and isolate setup with a separate control. When only the outer read is observable, report that limitation.

## Examples from upstream tests

- [SciPy bracket minimum](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/optimize/tests/test_bracket.py#L431-L497) derives iterations, checks three initial evaluations plus one per iteration against the callback and checks the bracket. [MemoizeJac](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/optimize/tests/test_optimize.py#L2802-L2852) checks both request orders and cumulative counts 1, 1, 2 after changing input.
- [Ceres WithTrustRegionMinimizer](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/evaluation_callback_test.cc#L188-L230) expects one preparation per rejected step and two per accepted step, minus the final Jacobian. This formula depends on that solver.
- [Jolt TestClosestHitPerBodyCollisionCollector](https://github.com/jrouwe/JoltPhysics/blob/7f019b736a52c6ab2585583d588308cd50615292/UnitTests/Physics/CastShapeTests.cpp#L504-L565) checks 20 possible hits, two closest-hit callbacks, body IDs and contact points. The callbacks reveal nothing about internal tree visits.

## Package starting points

| Owner | What to count and verify |
| --- | --- |
| [Core](../../packages/core/src/film/AutoMovieCoreCamera.test.ts) | Count searches per distinct selected clock and reads per selected track. Compare [camera playback](core-track-evaluation.md) at keys and loop seams. |
| [Motions](../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLay.test.ts) | Separate bridge work from the [arm arc](motion-trajectory.md). Check the fallback reuses the arc, bending changes the pose and reverting restores it. |
| [Human](../../packages/human/src/internal/limbs/nails/humanNails.test.ts) | Compare [grid sampling](sparse-morphs.md) with independent bilinear interpolation. Count fallback skin reads on monotone and folded grids. Zero fallback reads cannot bound column setup or search. |
| [Archetypes](../../packages/archetypes/src/internal/equine-animation-data/createEquineGaitTable.test.ts) | Count table and gait reads separately during setup and sampling. Derive distinct walk and trot expectations. Positive stride alone admits a constant. |

Report the fixture, bound, independent result and blind spots. Counts cannot establish elapsed time or frame rate.
