# src/services/AutoMovieKinematicsValueOrder.ts#AutoMovieKinematicsValueOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`order` delegates to `orderValues` (`src/internal/solve-order/orderValues.ts`), which lists moments from which values are kept (`listKeptUses`), detects containment/rings with `AutoMovieGeometryDependency` and cuts rings at the last statement (`orderRings`). It is a generic moment-dependency ordering for kept frames/values, independent of rigs/actions, and performs no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only kept uses and their dependent statements are processed; if no kept values exist, the steps list is empty, and no excluded physics work runs.
- Direct calculation: Dependency edges are built directly from statement read sets and moment seconds; topological order/rings come from `AutoMovieGeometryDependency.prepare`.
- Solving: No coordinate is solved; ring opening picks the last statement number deterministically and records a `conflict` finding.
- Decomposition: Kept uses are grouped by moment and statement; nested frames form dependency edges only where the inner value is contained by an outer kept value.
- Bounds: Ring detection either yields a DAG plan or a witness; each ring cuts one statement and terminates, and no tolerance is altered.
- Simplification: Reads-by-statement and nested use sets are indexed once; `orderRings` reuses the same needs array for ordering.
- Approximation: Ordering is exact graph topology; no numeric interpolation or approximation occurs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`order` is stateless and builds all indexes from `props`; it keeps no cache. The returned ordered steps are a single reusable schedule for the caller's value pass, and rerunning on the same inputs yields the same order.

- satisfied: true
