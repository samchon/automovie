# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.askRelations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`askRelations` delegates to `askRigRelations` (`src/internal/rig-asking/askRigRelations.ts`), which proves declared `apart`/`inside`/`covered` rig relations over coordinate ranges using `AutoMoviePhysicsClearancePreparing.prepare` and `proveGroup` over Geometry/Physics clearance. It is a generic explicit rig-relation query, uses only public Geometry/Physics/Interface roots, and computes no gravity, mass, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: If no relations or no measurable pairs exist it returns early; only links/pairs named by the relations are prepared and proof budgets are bounded by `most`.
- Direct calculation: Relation errors/missing data come directly from `readRigRelations`; measured pairs are read from prepared solids and ranges.
- Solving: No coordinate pose is solved; relation proof explores ranges via `proveGroup` with a `most` evaluation budget, no dynamics simulation or physics fallback.
- Decomposition: Relations are grouped into independent pair tasks (`groupPairs`) and each relation result is combined independently in input order.
- Bounds: Coordinate ranges from the rig (or fixed `options.pose`) bound all poses; undecided/untested results are reported with `missing`, and `most` bounds evaluations without relaxing tolerance.
- Simplification: Shared pieces are numbered once (`numbers`) and prepared together; missing relations short-circuit without geometry work.
- Approximation: Proofs use the rig relation tolerance and Geometry intervals; unresolved pairs are marked not passed with a missing reason rather than guessed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`askRelations` prepares one `AutoMoviePhysicsClearancePreparing` body list and per-relation ask structures per call; it keeps no state across calls and returns fresh results in declaration order.

- satisfied: true

# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.divide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`divide` delegates to `divideTotal` (`src/internal/rig-asking/divideTotal.ts`), dividing a total among coordinates by stated shares or rig comfort through `divideValue`, with an equal fallback when no least sum exists. It is a generic coordinate-share utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the supplied coordinate use is handled; one call to `divideValue` computes the split, with no body/span physics work.
- Direct calculation: `divideValue` returns the parts directly from stated shares or comfort weights and total; no iterative search.
- Solving: No coordinate/target solve and no simulation.
- Decomposition: The total is divided among the use's coordinates in order; separate uses are independent.
- Bounds: Equal fallback is taken when `divideValue` returns a diagnostic string (missing comfort); parts otherwise sum to the total by construction.
- Simplification: Direct delegation to the same `divideValue` used by base laying avoids duplicate share logic.
- Approximation: Exact division by stated shares/comfort; no numerical approximation beyond binary64 arithmetic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`divide` is stateless and lets request-side totals reuse the single comfort/share implementation in `least-work/divideValue` without re-preparing rig constraints.

- satisfied: true
