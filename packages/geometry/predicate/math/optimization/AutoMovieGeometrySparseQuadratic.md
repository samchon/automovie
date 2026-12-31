# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a reusable sparse convex quadratic program solver (`min x^T P x / 2 + q^T x` s.t. `lower <= A x <= upper`) over compressed sparse column patterns in `src/internal/quadratic-program/prepareSparseQuadratic.ts`, serving sparse spline fitting, multi-body constraints, and optimization callers across Geometry, Kinematics, and Physics without caller-specific rules. Earlier checks passed in `src/math/optimization/AutoMovieGeometrySparseQuadratic.test.ts` (earlier results, `45/45` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSparseQuadratic.ts`; validates sparsity and extracts diagonal/edge slots once during preparation, deferring conic symbolic factorization and numeric KKT factorization until `solve` reveals active finite bounds (`AutoMovieGeometrySparseQuadratic.test.ts`, earlier result `45/45`).
- Shape construction: Reviewed and inapplicable; sparse linear-algebra preparation.
- Spatial queries: Reviewed and inapplicable; sparse CSC graph structure only.
- Coupling: Reviewed and applied by separating fixed sparsity validation (`prepare`) from active-cone symbolic factorization (`QDLDL`) and numeric KKT factorization inside `IPrepared.solve`.
- Numerical decisions: Reviewed and applied; throws on incompatible dimensions or malformed CSC patterns via `bindSparseQuadraticMatrix` (earlier result `45/45`).
- Approximation: Reviewed and inapplicable; exact sparsity binding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across distinct `prepare` calls with zero global, `WeakMap`, input-attached, or argument-passed caches; precomputes `diagonal`, `edgeSlots`, `zeroEdges`, and `active` buffer once per sparsity pattern and binds them into the caller-owned `IPrepared` solver. Earlier checks passed in `AutoMovieGeometrySparseQuadratic.test.ts` (earlier result `45/45`): `1` symbolic and `1` numeric build on first solve, `0`/`0` rebuilds on repeat and RHS/linear edits, `0`/`1` on Hessian edit and restore with exact fresh and independent-solution parity.

- satisfied: true

# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.IPrepared.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns solving sparse convex quadratic programs against a prepared sparsity pattern via `IPrepared.solve` in `src/internal/quadratic-program/prepareSparseQuadratic.ts` (Clarabel 0.11.1 interior-point method with sparse QDLDL KKT factorization), returning either the minimizer and cost or structured `IAutoMovieConstraintError.IQuadratic` refusals across arbitrary sparse QPs. Earlier checks passed in `src/math/optimization/AutoMovieGeometrySparseQuadratic.test.ts` (earlier results, `45/45` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; excludes `-Infinity`/`+Infinity` inactive bounds, places `lower === upper` equalities into the zero cone without barrier diagonals, and skips symbolic and numeric rebuilds on repeat and RHS/linear-only updates (verified `1`/`1` cold, `0`/`0` repeat and RHS/linear edits, `0`/`1` Hessian edit and restore in `AutoMovieGeometrySparseQuadratic.test.ts`, earlier result `45/45`).
- Shape construction: Reviewed and inapplicable; convex QP solver.
- Spatial queries: Reviewed and inapplicable; sparse linear system solver.
- Coupling: Reviewed and applied via coupled sparse KKT interior-point solves (`solveQuadraticInterior`) with Clarabel equilibration, AMD/QDLDL symbolic tree, and numeric refactoring, previously verified against an independent exact solution (earlier result `45/45`).
- Numerical decisions: Reviewed and applied; rejects infeasible bounds before factoring, replays row equilibration pass-by-pass on RHS reuse to match fresh rounding order, and matches fresh solves across Hessian edits and restore (earlier result `45/45`).
- Approximation: Reviewed and inapplicable; converges iteratively to KKT optimality within Clarabel tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Zero global, `WeakMap`, input-attached, or argument-passed caches; reuse state (`latest`, `conic.numeric`, `conic.stateBuffer`) lives explicitly inside the caller-owned `IPrepared` instance. Earlier checks passed in `AutoMovieGeometrySparseQuadratic.test.ts` (earlier result `45/45`): `1` symbolic and `1` numeric build when new/invalidated, `0`/`0` rebuilds on repeat and RHS/linear updates, `0`/`1` on Hessian edits, and exact fresh parity after edit and restore.

- satisfied: true
