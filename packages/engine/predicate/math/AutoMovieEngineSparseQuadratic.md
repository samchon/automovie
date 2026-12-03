# src/math/AutoMovieEngineSparseQuadratic.ts#AutoMovieEngineSparseQuadratic.prepare

## @evidence contracts/development/common.md#meaningful-documentation

Preparation takes the Hessian's upper-triangle CSC pattern and the constraints'
CSC pattern. The returned solver accepts that same structure and a linear cost
and row bounds for each problem. The problem contract names the unbounded-side
values. A solve returns the minimiser and objective or a typed refusal.

## @evidence contracts/development/implementation.md#principled-implementation

As in the diagonal conic program, a fixed row contributes one equation in the
zero cone. On other rows a finite upper endpoint adds an upper inequality and a
finite lower endpoint adds its negated inequality. The solver keeps its
convergence and refusal criteria.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation owns the input CSC pattern. A solve binds one compact conic pattern
for the current fixed rows and finite inequality sides, and maps each retained
coefficient back to its input slot. Consecutive solves with the same conic row
pattern reuse the symbolic factor.
Unchanged coefficients also reuse equilibration and the initial factor. The
solver retains one pattern and one numeric binding. Each fixed row uses one KKT
row and one set of coefficient slots. Absent sides use no slots.
