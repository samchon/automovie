# src/services/AutoMovieKinematicsMotionDemand.ts#AutoMovieKinematicsMotionDemand.trace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`trace` delegates to `traceMotionDemand` (`src/internal/least-work/traceMotionDemand.ts`), which walks geometric dependencies backward from requested outputs, choices, and required statements across arbitrary rigs and actions. Excluded mass, gravity, equilibrium, force-load, and loose-simulation demand closure have been removed (`declaredMasses`, `forceBodies`, `needLoose`, `readLoads`, `heavyOf`/`listHeavy`, `falling`, and `staging.staging.gravity` checks removed from `traceMotionDemand.ts`); demand traces strictly authored targets, curves, frames, ties, attachments, and explicitly requested clearance groups.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Empty demand paths return zero work early, output spans and link filters restrict demanded unknowns, and zero mass, gravity, volume, equilibrium, loose-simulation, or unrequested collision work runs.
- Direct calculation: Dependency closure follows statement reads and writes, geometric frame sources, ties, and moment bounds directly without solving curves or poses.
- Solving: No numeric coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Unknowns are indexed by `numberOwners`/`unknownNumbers`, grouped with `addMomentSpan` and tie rows, and walked backward only from requested outputs, decisions, and required statements.
- Bounds: Moment spans are clipped with `momentBounds`; only needed statements are marked active and skipped statements are listed in `unread`.
- Simplification: `outputs === null` short-circuits to all bodies and statements; matching `plan.staging === staging && plan.reads === reads` reuses expanded statement demands, and overlapping spans merge once.
- Approximation: Demand is a conservative graph-reachability closure over statement dependencies with no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`trace` builds all lookup maps locally per call and retains no module-level cache; optional caller-supplied `plan` reuse is guarded by exact object identity (`plan.staging === staging && plan.reads === reads`), agreeing identically with a fresh trace on edits and undo.

- satisfied: true
