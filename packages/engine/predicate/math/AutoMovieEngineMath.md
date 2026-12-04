# src/math/AutoMovieEngineMath.ts#AutoMovieEngineMath.measureQuadraticState

## @evidence contracts/development/common.md#meaningful-documentation

The reader takes an equilibrated conic program and its homogeneous iterate. It reports the equation residuals and certificate quantities for termination, and removes the objective scale from the reported objectives and gap.

## @evidence contracts/development/implementation.md#principled-implementation

The certificate uses the residual components `-Aᵀz` and `Ax+s` before the other homogeneous terms enter. The ordinary `Px` starts with diagonal terms and takes each edge in stored order. The compensated dual residual starts from `-Aᵀz`, takes the negated edges in the same stored order, and then adds the negated diagonal and `qτ` terms. Both accumulators keep their original binary64 operations and rounding points.

## @evidence contracts/development/implementation.md#efficient-algorithms

One constraint traversal reads each coefficient for the two products with `x` and `z`. One Hessian edge traversal reads each coefficient and its two iterate entries for the ordinary and compensated sums. The vector work is linear in the program dimensions and stored nonzero count. The standalone reader owns the ordinary product buffer for the duration of the call.

# src/math/AutoMovieEngineMath.ts#AutoMovieEngineMath.solveQuadraticInterior

## @evidence contracts/development/common.md#meaningful-documentation

The solver borrows workspace for the homogeneous iterate and accepts the equilibrated program with an optional initial factor solve. It returns the termination status, residuals, objectives, and owned primal and original-row dual values.

## @evidence contracts/development/implementation.md#principled-implementation

The predictor and corrector use the same homogeneous iterate and its Schur terms. The combined direction advances the iterate along the positivity-limited step. Termination measures each resulting iterate at the cited Clarabel feasibility and gap thresholds. Numerical refusal and reduced accuracy have distinct statuses from full convergence.

## @evidence contracts/development/implementation.md#efficient-algorithms

The solver owns one Hessian product buffer sized to the primal iterate and overwrites it after each accepted step. Residual measurement and the Newton directions consume that product while the iterate is current. The constant equality-only factor and solve are reused across iterations because the zero cone has a fixed diagonal. Results leave the solve in owned arrays.
