# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `findingsOf` (`src/internal/finding-placing/findingsOf.ts`), returning `warnings` or `errors + warnings` from a staging result. It is a generic result-to-finding adapter with no action/rig logic and no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It inspects only the result fields; no body/span or physics work.
- Direct calculation: It directly copies the error/warning arrays or returns the frozen empty list.
- Solving: No coordinate/target solve or simulation.
- Decomposition: It separates errors from warnings deterministically by result shape.
- Bounds: No numeric bound is computed or changed.
- Simplification: Returns the shared frozen `NONE` for warning-free success and copies arrays without extra formatting.
- Approximation: No numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is stateless and returns exactly the findings already produced by the owning operation; it stores nothing and does not duplicate preparation.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.distinct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`distinct` delegates to `distinctFindings` (`src/internal/finding-placing/distinctFindings.ts`), deduplicating findings by producer/severity/kind/segments/reason and digesting tied locations. It is a generic finding utility with no animation physics or body-specific logic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `length <= 1` returns directly; otherwise one pass over findings, with digesting only for colliding place keys.
- Direct calculation: Keys are built directly from field lengths/content; full digest comparison is invoked only when place keys tie.
- Solving: No solve or simulation.
- Decomposition: Findings are grouped by injective `placeKey`, then compared by `digestPlainContent` within groups.
- Bounds: Exact equality of key and digest decides duplicates; no tolerance is involved.
- Simplification: Hash-key bucketing avoids quadratic pairwise digesting, and shared frozen/single elem returns avoid allocation.
- Approximation: Digest comparison is exact within the geometry plain-content implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`distinct` keeps its local result map inside one call and retains no cache; identical inputs yield the same ordered unique list.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`locate` delegates to `locateFindings` (`src/internal/finding-placing/locateFindings.ts`), rewriting statement-relative finding segments to declaration paths with `locateStatement`. It is a generic finding-location utility independent of motion dynamics and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Successful results without warnings return immediately; only statement findings are mapped, and no excluded work occurs.
- Direct calculation: Each statement finding path is resolved directly by `locateStatement` from the given resolved statement list.
- Solving: No solve or simulation.
- Decomposition: Mapping is per finding; resolved statement paths are cached in a local `paths` map for repeated findings.
- Bounds: Non-statement findings and unknown statements are passed through unchanged; no numeric tolerance is involved.
- Simplification: The per-call `paths` cache avoids repeating `findDeclaration` for the same statement.
- Approximation: Exact path remapping; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`locate` builds only local maps per call and returns a new result preserving value/warnings/errors; it retains no state and reuses the shared `locateStatement` implementation.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.locateStatement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`locateStatement` delegates to `findDeclaration(statements, address).at` (`src/internal/finding-placing/locateStatement.ts`), turning a resolved statement address into its declaration path. It is a generic address resolver and performs no animation physics or dynamics work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One address lookup over the declarations; no body/span/physics work.
- Direct calculation: `findDeclaration` returns the declaration path directly.
- Solving: No solve or simulation.
- Decomposition: Address path/passes are matched against declaration nodes in one traversal.
- Bounds: Missing declarations have no resolved path; no tolerance is involved.
- Simplification: Reuses `findDeclaration` rather than duplicating address traversal.
- Approximation: Exact structural address match.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`locateStatement` is stateless; callers that map many findings reuse their own path cache (`locateFindings`) rather than preparing declarations repeatedly.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`write` delegates to `stagingFinding` (`src/internal/finding-placing/stagingFinding.ts`), filling default compiler-domain fields around a caller-provided finding. It is a generic finding constructor with no action or rig specialization and no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One object spread and array literals only; no body/span work.
- Direct calculation: Returns the object directly with compiler defaults and supplied fields.
- Solving: No solve or simulation.
- Decomposition: No decomposition needed.
- Bounds: No numeric bound or tolerance is evaluated or changed.
- Simplification: The caller's supplied fields override defaults in a single literal.
- Approximation: No numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`write` is stateless and returns a plain relative finding object; it retains no cache or shared mutable defaults.

- satisfied: true
