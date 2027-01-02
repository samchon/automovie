# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` delegates to `resolveStatement` (`src/internal/staging-reading/resolveStatement.ts`), which reconstructs the staging reading and resolves one additional statement across arbitrary rigs and actions using Geometry and Interface only. Because it shares the staging reader (`resolveFrame`, `plainNumber`, `addFrameEnds`, `addMeasures`), `mass` frames and gravity-derived `pendulum` numbers are rejected with `unsupported` findings and `support`/`power`/`mass`/`loose` read sources are omitted, performing zero mass, gravity, equilibrium, or loose-simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reconstruction scales with staging statements and the requested statement, and excluded `mass` frames and `pendulum` numbers are rejected in O(1) with zero mass, gravity, volume, or equilibrium work.
- Direct calculation: Names, moments, and bounds are resolved directly from the staging graph (`readMended`, `readAgainst`, `goalWindow`) without solving curves or poses.
- Solving: No coordinates are solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: The prepared reading separates declared moments and durations from derived entries, and each question reads only its own statement operands.
- Bounds: Invalid fields follow shared reader mending rules; moments absent from the staging return no value with localized findings, without relaxing tolerances.
- Simplification: Reuses `resolveStatement.prepare(staging)` so structural indexes are built once for the question.
- Approximation: Exact structural interpretation; no numeric approximation or curve fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`resolve` builds a fresh reading per call via `resolveStatement.prepare(staging)(statement)` and retains zero cache or state across calls.

- satisfied: true

# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns a request-scoped closure that lazily builds one `resolveStatement.prepare(staging)` reading and resolves successive statements against it across arbitrary rigs and actions. Because it uses the cleaned staging reader (`resolveFrame`, `plainNumber`, `addFrameEnds`, `addMeasures`), `mass` frames and gravity-derived `pendulum` numbers are rejected with `unsupported` findings and excluded mass, support, and loose-simulation read sources are omitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The staging graph is prepared once per returned closure rather than per statement, and excluded mass, gravity, volume, equilibrium, and loose-simulation declarations perform zero excluded work.
- Direct calculation: Successive questions resolve operands directly from the prepared reading without solving curves or poses.
- Solving: No coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: All questions share moment, duration, and statement indexes from the single prepared reading while resolving each question's own operands independently.
- Bounds: Absent moments yield `null`; invalid fields follow shared reader mending rules without relaxing tolerances.
- Simplification: Lazy closure construction amortizes one staging-graph rebuild across repeated queries on one immutable staging.
- Approximation: Exact structural resolution with no numeric fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` explicitly creates a caller-owned, request-scoped closure (`let ask`) bound to one immutable `staging` with zero module-level cache; its contract requires calling `prepare` again after any staging edit, matching fresh `resolve` identically.

- satisfied: true
