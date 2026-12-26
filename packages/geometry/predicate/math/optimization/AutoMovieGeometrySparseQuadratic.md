# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.IPrepared.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`solve` (src/math/optimization/AutoMovieGeometrySparseQuadratic.ts:95) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `solve` (src/math/optimization/AutoMovieGeometrySparseQuadratic.ts:95) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `solve` (src/math/optimization/AutoMovieGeometrySparseQuadratic.ts:95) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/math/optimization/AutoMovieGeometrySparseQuadratic.ts#AutoMovieGeometrySparseQuadratic.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `prepareSparseQuadratic`, `bindSparseQuadraticMatrix`, `matchesSparseQuadraticPattern`, `prepareSparseQuadraticConic`, `prepareSparseQuadraticNumeric`, `solveQuadraticInterior`, `prepareKktFactor`, `refuseSparseQuadratic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/math/optimization/AutoMovieGeometrySparseQuadratic.ts:106) is decided solely by the sparse CSC Hessian/constraint patterns, problem values, bounds and Clarabel interior-point constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `prepareSparseQuadratic`, `bindSparseQuadraticMatrix`, `matchesSparseQuadraticPattern`, `prepareSparseQuadraticConic`, `prepareSparseQuadraticNumeric`, `solveQuadraticInterior`, `prepareKktFactor`, `refuseSparseQuadratic`) was read in full. Method: Clarabel 0.11.1 homogeneous self-dual primal-dual interior-point QP solver over zero and nonnegative cones (`SPARSE_QUADRATIC_EQUALITY = 4`) with Ruiz equilibration, AMD + QDLDL symbolic/numeric KKT factorization (`prepareKktFactor`), and Clarabel `update_b`/`update_q` factor reuse; iteration cap `100` and tolerance `1e-9` return structured `"infeasible" | "unbounded" | "stalled"` refusals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometrySparseQuadratic.test.ts across scales `0.1..10`, equality/inequality constraints, RHS/linear-term factor reuse, infeasible/`NaN`-bound refusals and incompatible pattern dimension throws.

- satisfied: true
