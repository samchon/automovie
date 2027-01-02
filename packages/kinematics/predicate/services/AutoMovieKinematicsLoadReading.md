# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReader.over` is implemented by `prepareRelationLoads` (`src/internal/motion-measuring/prepareRelationLoads.ts`) delegating to `findLoadOver` (`src/internal/motion-measuring/findLoadOver.ts`), which explicitly reports relation force-bound queries as uncalculated (`second: null`, descriptive `missing` string) without invoking `prepareBearingMeasure`, `measureMassSupport`, or any mass/force equilibrium computation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Checks relation bounds and clipped interval in O(1) and performs zero mass, gravity, volume, equilibrium, or contact-bearing work.
- Direct calculation: Returns `{ second: null, missing: null }` for empty clipped intervals and `{ second: null, missing: ... }` for active or out-of-range relations directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single O(1) interval check per queried relation.
- Bounds: Explicit `missing` explanation without inventing forces or relaxing tolerances.
- Simplification: Short-circuits before creating any context or bearing table.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IReader.over` is stateless on the returned reader, allocates no bearing or search cache, and produces identical results across repeated calls and arbitrary intervals.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReader.read` is implemented by `prepareRelationLoads` (`src/internal/motion-measuring/prepareRelationLoads.ts`), which tests relation activity via `holdsAt(interval, second, side)` and returns `null` for inactive relations and `{ type: "unknown", missing }` for active relations without running `prepareBearingMeasure`, `measureMassSupport`, or any mass/equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Checks only relation activity intervals (`O(R)`) with zero mass, gravity, volume, equilibrium, or contact-bearing work.
- Direct calculation: Maps each relation directly via `holdsAt(interval, second, side)` to `null` or `{ type: "unknown", missing }`.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Each relation in `motion.relations` is checked independently at `(second, side)`.
- Bounds: Exact interval membership via `holdsAt`; active loads explicitly report `unknown` without fabricating force values.
- Simplification: Eliminates all context, occurrence-table, and bearing-measure preparation.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IReader.read` is stateless across calls and agrees identically on forward playback, reverse playback, and arbitrary seeks without preparing, rebuilding, or solving during reads.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`over` delegates to `findLoadOver` (`src/internal/motion-measuring/findLoadOver.ts`), which explicitly reports relation force-bound queries as uncalculated without constructing a bearing measure or running mass-support equilibrium.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: O(1) relation and interval check with zero mass, gravity, volume, equilibrium, or bearing work.
- Direct calculation: Computes clipped `[start, end]` and returns `{ second: null, missing }` directly.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single O(1) check per call.
- Bounds: Explicit `missing` status with no invented values or tolerance relaxation.
- Simplification: Allocates no context, search state, or bearing tables.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`over` is completely stateless per call, retains no cache, and produces deterministic results.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns `prepareRelationLoads` (`src/internal/motion-measuring/prepareRelationLoads.ts`), which constructs a lightweight pure-interval reader (plus a fixed-size `index` `Int32Array` in `"occurrences"` mode) and never builds bearing tables, mass-support solvers, or equilibrium contexts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Allocates only the reader object (and `index` buffer in `"occurrences"` mode), performing zero mass, gravity, volume, equilibrium, or contact-bearing work.
- Direct calculation: Returned `read` and `over` closures perform direct interval checks (`holdsAt`, `findLoadOver`).
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Separates reader construction in `prepare()` from O(R)/O(1) interval queries during `read`/`over`.
- Bounds: Inactive relations return `null`; active relations return `unknown` with an explicit exclusion message.
- Simplification: Avoids all `createContext`, `prepareBearingMeasure`, and `standingLoads` preparation.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` constructs a stateless, request-scoped reader once before playback with zero module-level cache; `read` and `over` perform no preparation, rebuilding, or solving on any call and agree across arbitrary seeks.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readRelationLoads` (`src/internal/motion-measuring/readRelationLoads.ts`) -> `prepareRelationLoads(props, "instant").read(...)`, checking relation activity intervals directly and returning `null` or `{ type: "unknown", missing }` with zero mass, gravity, force, or equilibrium calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Evaluates only `holdsAt` per relation (`O(R)`) with zero mass, gravity, volume, equilibrium, or contact-bearing work.
- Direct calculation: Directly maps each relation interval to `null` or `{ type: "unknown", missing }`.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Independent interval check per relation in motion order.
- Bounds: Exact `holdsAt` interval check; active relations explicitly report `unknown`.
- Simplification: Zero context or bearing preparation per call.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is completely stateless per call, retains no cache, and agrees identically across arbitrary seeks and repeated calls.

- satisfied: true
