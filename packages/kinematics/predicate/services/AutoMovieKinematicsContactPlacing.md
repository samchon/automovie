# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Chooses constant values for rested contact directions over each contact interval (and continuing relation chains) so contacts stay stationary within surface outlines, chain reach, and non-overlapping footprints (`src/internal/contact-placing/placeContacts.ts`). General across unrelated rigs and surfaces (`HORSE_TROTS_STAGING`, `SIX_LEGGED_RIG`, `GROUND_RIG`, hollow patches, moving decks, and 2-link crane arms in `src/services/AutoMovieKinematicsContactPlacing.test.ts`), with no motion-, action-, character-, or rig-specific branches. Delegates reach bounds to `AutoMovieKinematicsReach.bound` and single-contact placement to `placeContact`; runs zero full-body IK solves or simulations. All `ContactPlacing` controls passed locally and the earlier Kinematics suite passed 935/935 files and 6,391/6,391 tests.

In earlier testing, `placeRelationSide.test.ts` rejected both held instants one rounding step outside the schedule. The phase builder groups these instants at the endpoints. Kinematics needs to use the same cut for the held pose and to keep reporting distant or absent instants.

In an earlier check, the sliding-foot case also showed an exact 0 s hold inside the staging whose contact preview had no covering phase. A held link needs only its original pose. A common mass still needs a phase for its carriers. The reader now distinguishes these and uses the same rounding rule as `groupMoments`. In earlier testing, 133 selected checks in nine files passed including the public contact placement suite, both held endpoints, the distant and absent instants and the mass carrying another body. Both sliding-foot cases resolved their frames. They still missed the floor by 35.92 mm because the Motions declaration used the tilted shank as the sliding plane.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately (`[]`) when no relation has a `"rested"` direction; accepts an optional closed `relations` subset that `listContactSpans` iterates directly (`relations ?? staging.statements.keys()`) so unrequested relations incur zero span, reach, or outline work (`a step retains a continuing chain and its occupied neighbour across the join, but not a later visit` verifies `requested: 3` places only relation 3).
- Direct calculation: reviewed and applied. Settles start-pose contacts directly via `startContact`, joins continuing contacts via hashed `ending` buckets (`frameSignature` + end time) instead of quadratic all-pairs scans, and uses a single-row fast path (`open.length === 1`) to avoid building the interval index.
- Solving: reviewed and applied. Only solves local 2D surface projection and footprint non-overlap displacement (`placeContact`) for open rested contacts; no full-rig IK or physics simulation runs.
- Decomposition: reviewed and applied. Merges contiguous same-frame contacts into one `IRow` before placing, settles fixed/starting contacts first, and indexes overlapping intervals via `indexContacts` when `open.length > 1` so temporally disjoint contacts never interact.
- Bounds: reviewed and applied. Clamps placements to surface outlines (`a hollow outline keeps an end on one of its parts, by the least way`) and chain reach bounds (`waits for the reach of chains: a carrier is refused above the speed that both ends of a contact allow`), reporting `conflict` or `missed` when infeasible.
- Simplification: reviewed and applied. `src/internal/contact-placing/placeContacts.ts` partitions `spans` into `rested` and `other` in a single pass and memoizes `listDirections` per statement in `directionLists` (previously passed).
- Approximation: reviewed and not applicable. Uses exact geometric projection onto surface outlines and chain reach circles with exact findings for unreachable or conflicting placements.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with no module-level cache or `WeakMap`; `relations` supports scoped re-placement of one connected contact neighborhood without visiting unrelated contacts, `directionLists` memoizes `listDirections` within each call, and `packages/compiler/src/internal/staging-compilation/registerPasses.ts` memoizes `AutoMovieKinematicsContactPlacing.place` via `keep("contact", ...)`. `src/services/AutoMovieKinematicsContactPlacing.test.ts` (`a step retains a continuing chain and its occupied neighbour across the join, but not a later visit`) verifies scoped placement, edit invalidation, and exact restore parity against fresh placement (previously passed).

- satisfied: true
