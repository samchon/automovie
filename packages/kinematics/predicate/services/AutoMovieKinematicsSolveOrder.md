# src/services/AutoMovieKinematicsSolveOrder.ts#AutoMovieKinematicsSolveOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Decomposes active statements at a moment into ordered coupled strongly-connected solve parts (`parts`), rigid-carried bodies (`carried`), shared loads (`shared`), and fixed-input statements (`given`) via `src/internal/solve-order/prepareOrder.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates statement reads to `props.reads` (`AutoMovieKinematicsStatementReads`), demand pruning to `leaveUnread`, leadership graphs to `prepareLeaders`, carry elimination to `findCarried`, and Tarjan/SCC partitioning to `findParts`; `src/services/AutoMovieKinematicsSolveOrder.test.ts` tests `PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `TWO_LEGGED_RIG`, `FOUR_LEGGED_RIG`, `EXCAVATOR_RIG`, 8/16-limb demand isolation, and one-shot cache-bypass/edit-restore parity. Full `AutoMovieKinematicsSolveOrder.test.ts` and `prepareSolvePlan.test.ts` (#8362) passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests), and updated `prepareOrder.ts` and `AutoMovieKinematicsSolveOrder.test.ts` passed all 31 selected cases across seven files in earlier local checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prunes unread non-required statements via `leaveUnread` (`one requested hinge among %i independent limbs keeps only its live rows` checks 1 vs 2 vs `count` live rows and columns at 8 and 16 limbs), eliminates rigidly carried bodies (`a body that is held whole follows without a solve, unless it has to share a miss`), and skips `carryWalks` unless `hasPartialCarry[0]` is true.
- Direct calculation: reviewed and applied. Computes dependency graph, leader chains, and topological strongly-connected components purely from static statement reads and unknown indices with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero numerical solves or simulations run inside `order`.
- Decomposition: reviewed and applied. Splits independent statement/unknown subgraphs into separate `parts` ordered deterministically by smallest statement index and couples only statements that share unknowns or form dependency cycles.
- Bounds: reviewed and not applicable. Exact graph partitioning.
- Simplification: reviewed and applied. `src/internal/solve-order/prepareOrder.ts` and `src/services/AutoMovieKinematicsSolveOrder.ts` route one-shot public `order` through `prepareOrder(props.staging, props.reads, false)(props)` to bypass discarded cache `Map`s and `active.join()`/`rows.join()` key formatting (`joinCalls === 0` in `AutoMovieKinematicsSolveOrder.test.ts`, previously passed), uses a plain still loop, and builds `holderByBody` lazily as an `Int32Array` in `isBorne`.
- Approximation: reviewed and not applicable. Exact deterministic graph decomposition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Internal multi-query callers reuse `prepareOrder` and `prepareSolvePlan` per `(staging, reads)` without global caches or `WeakMap`, while one-shot public `order` bypasses discarded cache setup and key formatting (`joinCalls === 0`) and preserves exact edit/restore/fresh parity (`AutoMovieKinematicsSolveOrder.test.ts`, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics), requiring zero playback solves.

- satisfied: true
