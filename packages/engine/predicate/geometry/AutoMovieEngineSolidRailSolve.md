# src/geometry/AutoMovieEngineSolidRailSolve.ts#AutoMovieEngineSolidRailSolve.project

## @evidence contracts/development/common.md#meaningful-documentation

Identifies the receiving jet, world direction, chart coefficients at unit world speed and conditions that return null.

## @evidence contracts/development/implementation.md#principled-implementation

The two dot-product equations require the residual to be perpendicular to both receiving tangents. Their Gram matrix gives the orthogonal tangent-plane projection. Normalization uses the length of the resulting world tangent. A singular basis or vanishing projected tangent cannot produce a direction.

## @evidence contracts/development/implementation.md#efficient-algorithms

Uses the already available receiving jet for one two-dimensional linear solve and one normalization. There is no retained state or additional surface evaluation.
