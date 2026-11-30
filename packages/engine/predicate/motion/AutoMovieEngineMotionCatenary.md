# src/motion/AutoMovieEngineMotionCatenary.ts#AutoMovieEngineMotionCatenary.solve

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the physical model (a uniform, inextensible, perfectly flexible line under gravity along `−Y`), the length equation and its source, how the shape parameter is found and why the bracket holds, where the vertex lies, how points are placed by arc length, and the two limits: a vertically aligned line hanging doubled and a line no longer than its chord returned taut, with the law deciding what a taut line means.

## @evidence contracts/development/implementation.md#principled-implementation

The line is Routh's catenary: `sqrt(L² − v²) = 2a sinh(h / 2a)` solved for `ξ = h / 2a` from `sinh ξ / ξ = r`, whose left side increases strictly from 1, so bisection between 0 and the smaller of two proven upper bounds (`sinh ξ ≥ ξ + ξ³ / 6` and `sinh ξ ≥ (e^ξ − 1) / 2`) converges to the unique root. The bisection stops when the bracket can no longer be split in binary64, a rule independent of the machine. Points are placed by arc length from the vertex in closed form, `x = x_m + a asinh(s / a)`, and the rise `sqrt(a² + s²) − sqrt(a² + s0²)` is formed as a quotient without cancellation. A vertical line, or a run so small the ratio overflows, takes the exact doubled limit `a = 0` rather than a near-singular bisection. The tangent is the closed-form derivative, and the fold of a doubled line is assigned the rising direction so the reading is defined everywhere.

## @evidence contracts/development/implementation.md#efficient-algorithms

A solve runs one bisection of at most a few dozen halvings to binary64 resolution and keeps four numbers. Each point or tangent read is a constant number of hyperbolic and square-root evaluations, with no search and no table, so a line of any length is read at any share in constant time.
