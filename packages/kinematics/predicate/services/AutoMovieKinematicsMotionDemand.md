# src/services/AutoMovieKinematicsMotionDemand.ts#AutoMovieKinematicsMotionDemand.trace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Backward reachability and liveness analysis over a resolved staging (`src/internal/least-work/traceMotionDemand.ts`) that traces from requested outputs, judged conditions, required goals, contact-sampling reports, and branch choices to the minimal set of body unknowns, moment spans, and statements required to compute them without altering observed values. Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsMotionDemand.test.ts` demonstrates the capability on three unrelated rigs (`TWO_LEGGED_RIG`, `FOUR_LEGGED_RIG`, `EXCAVATOR_RIG`) and three unrelated stagings (`PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`) (full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated controls previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately for `outputs === null` (marking all bodies/statements needed), returns immediately before reading the statement graph when no outputs, branch choices, contact-sampling reports, conditions, required goals, or setless meetings exist (`no output and no judgement leave the statement graph unread` asserts `visits === 0` before and after an active-output edit/restore cycle in `AutoMovieKinematicsMotionDemand.test.ts`, previously passed), skips indexing `reads.ties` when the initial worklist is empty, and `restedCoordinates` omits joints whose combined centre-of-mass shift stays under one-tenth of `tolerance.distance`.
- Direct calculation: reviewed and applied. Uses static graph reachability over resolved reads, kinematic ancestor paths (`wayToLink`), and mass-lever bounds (`restedCoordinates`) without evaluating any poses or solving any times.
- Solving: reviewed and not applicable. Pure backward graph closure with no constraint solver or simulation.
- Decomposition: reviewed and applied. Tracks separate worklists for unknowns, statements, and moments, propagates each tie row only when `addMomentSpan` enlarges that tie's span set, and memoizes per-body `weights` and `heavy` coordinate subsets lazily on first visit.
- Bounds: reviewed and applied. `restedCoordinates` bounds the worst-case centre-of-mass contribution of distal links against `0.1 * staging.staging.tolerance.distance`, verified across 50 random poses per rig and tolerance in `src/services/AutoMovieKinematicsMotionDemand.test.ts` (`move the centre by less than was allowed in every drawn pose`), falling back to keeping all joints when mass/solid data is absent.
- Simplification: reviewed and applied. `src/internal/least-work/traceMotionDemand.ts` short-circuits before building index tables when no demand seed exists and uses nested numeric `Map<number, Map<number, Group>>` instead of string-keyed span bucketing (`AutoMovieKinematicsMotionDemand.test.ts` previously passed).
- Approximation: reviewed and applied. Leaving out low-mass distal joints under balance demand is conservatively bounded by `0.1 * tolerance.distance` and falls back to retaining all joints whenever link mass or solid geometry is unavailable (verified in `AutoMovieKinematicsMotionDemand.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `AutoMovieKinematicsStatementReads.find` output (`props.reads`), `weighLinks`, and `restedCoordinates`, skips graph setup when unseeded (`visits === 0`), caches `weights[body]` and `heavy[body]` locally per call with no global caches or `WeakMap`, preserves edit/restore parity (`AutoMovieKinematicsMotionDemand.test.ts`, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics), and requires zero playback solves.

- satisfied: true
