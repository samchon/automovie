# src/services/AutoMovieKinematicsStretchOrder.ts#AutoMovieKinematicsStretchOrder.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bind` returns `bindStretches()` (`src/internal/solve-order/bindStretches.ts`), which builds a request-scoped binder over `prepareSets(staging, reads)` and delegates to `orderStretches` (`src/internal/solve-order/orderStretches.ts`). `orderStretches` ignores loose dynamics simulation requests (`requests = []`), and `readSources`/`addFrameEnds`/`addMeasures` omit mass, support, and loose-simulation read sources, so the bound pass orders purely kinematic body stretches across arbitrary rigs and actions with zero gravity, mass, equilibrium, or loose-simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Prepared dependency sets skip rebuilding only for identical staging forms within one bound compilation, and zero loose-simulation requests or excluded mass/equilibrium reads are ordered.
- Direct calculation: Dependency order comes directly from `prepareSets`/`findBodyReadings` and `orderRings`; no curves or poses are solved.
- Solving: No coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: The request-scoped `known` map keys prepared sets by `reads` and validates staging form via `isSame`, splitting bodies into independent stretches and dependency steps.
- Bounds: Every body stretch is covered behind `begin`; cyclic waits are broken cleanly and no tolerance is relaxed.
- Simplification: Prepared sets are reused across retimings of the same staging form within one compilation; `isSame` avoids redundant set construction when only seconds change.
- Approximation: Exact dependency-graph ordering; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bind` creates an explicit, caller-owned request-scoped binder (`registerPasses.ts`) with zero module-level or cross-request state. `bindStretches` verifies `isSame(prepared.staging, staging)` for every call and rebuilds `prepareSets` whenever clearance, body rigs, fixed flags, starts, or statement references change, always agreeing identically with a fresh `order` call.

- satisfied: true

# src/services/AutoMovieKinematicsStretchOrder.ts#AutoMovieKinematicsStretchOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`order` calls `orderStretches(props, prepareSets(props.staging, props.reads))` (`src/internal/solve-order/orderStretches.ts`), ordering kinematic body stretches from statement readings. It is generic over rigs and actions, ignores loose dynamics simulation requests (`requests = []` in `orderStretches`), and consumes pure-kinematic reads from `readSources`/`addFrameEnds`/`addMeasures` with zero mass, gravity, equilibrium, or loose-simulation dependencies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only staged bodies and their geometric inter-body readings are processed; loose simulation requests and excluded mass/force reads incur zero work.
- Direct calculation: Dependencies are constructed directly from `prepareSets`/`findBodyReadings` and partitioned by `cutBodies` and `orderRings`; no curves or poses are solved.
- Solving: No coordinate is solved; zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Bodies are split at cross-read times into stretches and grouped into dependency steps by `orderRings`, keeping mutual readers in one coupled step and unrelated bodies independent.
- Bounds: Behind `begin` only remaining time is ordered; cyclic preview waits are dropped without relaxing tolerances.
- Simplification: `prepareStretchPieces` indexes chronological pieces once, and mutual-read cycles collapse into one step rather than repeated solves.
- Approximation: Exact dependency and stretch-order graph; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`order` is completely stateless per call, rebuilding `prepareSets` from the supplied inputs with zero retained cache and producing identical ordering across repeated calls.

- satisfied: true
