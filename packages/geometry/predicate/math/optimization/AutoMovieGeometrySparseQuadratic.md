# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.IPrepared.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.solve` is implemented by the prepared sparse sparsity handle returned from `src/internal/quadratic-program/prepareSparseQuadratic.ts#prepareSparseQuadratic` and exposed by `AutoMovieGeometrySparseQuadratic.prepare`. It solves one convex quadratic program of the prepared pattern and returns the minimizer/cost or constraint findings. It owns sparse quadratic solves in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One sparse convex QP solution is requested; the prepared symbolic factorization is reused while numeric refactorization occurs as cone diagonal changes.
- Shape construction: Inapplicable; numerical optimization rather than geometric shape construction.
- Spatial queries: Inapplicable; sparse KKT/QDLDL factorization replaces spatial querying; conic row pattern determines shared symbolic factorization.
- Coupling: Fixed rows enter the zero cone, finite bound sides the nonnegative cone; successive identical Hessian/constraint coefficients share equilibration and initial factor, while changed linear terms are scaled per Clarabel `update_q` semantics.
- Numerical decisions: Binary64 interior-point/QDLDL factorization port from Clarabel 0.11.1, with compressed sparse columns and quasidefinite factorization handled in the quadratic-program internals.
- Approximation: Solver returns minimization result or structured refusal? The sparse adapter's `IResult` reports findings; CG/refinement convergence is governed by the ported Clarabel termination criteria rather than hidden relaxation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared handle owns symbolic factorization and reuses it across solves for the same sparsity/conic pattern; numeric factors/equilibration are reused when coefficients agree, and no global cache exists.
- satisfied: true

# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards pattern matrices to `src/internal/quadratic-program/prepareSparseQuadratic.ts#prepareSparseQuadratic`, returning a solver that reuses the elimination tree and consecutive right-hand-side factors. It owns sparse quadratic program preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One prepared solver is requested; sparsity validation, approximate-minimum-degree ordering and symbolic QDLDL factorization are performed once per pattern.
- Shape construction: Inapplicable; optimization pattern preparation only.
- Spatial queries: Inapplicable; sparse matrix ordering/factorization rather than spatial search.
- Coupling: Hessian/constraint patterns, fixed-row conic classification and pattern identity are coupled into retained symbolic/numeric bindings; pattern mismatches reject.
- Numerical decisions: Binary64 sparse factor construction with Clarabel port constants and pattern/ordering determinism.
- Approximation: Symbolic factorization is exact for the prepared sparsity pattern; numerical accuracy/termination follows the solver's ported criteria, and refusals are returned rather than hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned prepared solver explicitly retains the elimination tree/symbolic factor and numeric bindings for reuse across solves of the same pattern; no global or hidden cache on caller data exists.
- satisfied: true
