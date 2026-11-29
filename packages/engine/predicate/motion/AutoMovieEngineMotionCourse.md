# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.plan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc lists every defect the result names, with the reachable range and the longest transition that fits, and the namespace JSDoc explains the speed profile, the clothoid legs, `transition`, the published steps and easements and the bit-identity of courses without clothoids.

## @evidence contracts/development/implementation.md#principled-implementation

The legs are laid by the archetype course's moved arithmetic: arcs and straights in their closed forms, grades through the exact-ratio fallback, speeds by the engine's `speedProfile`, so a course without clothoids keeps its bits (the archetype ride tests pass unchanged). A clothoid row's place is the integral of `(sin θ, cos θ)` with `θ` quadratic in distance, cut into pieces of at most half a radian of heading change and summed by ten-point Gauss-Legendre (Abramowitz and Stegun 25.4.30), whose error on so short a piece is below a double's precision; the test checks it against the Fresnel power series. A transition takes half its length from each leg beside a curvature step and joins them through the mean curvature, so curvature is continuous, leg lengths are kept and, between straights and turns, the total heading change too. Defects are raised where they are found and returned as one `IFailure`.

## @evidence contracts/development/implementation.md#efficient-algorithms

Planning lays each row once, places each clothoid piece once, and lays the speed profile once. A state read is a binary search over rows, a closed-form arc or straight, or one ten-point quadrature within one piece, and one profile read. Plans retain only their rows, pieces and profile.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.timed

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the interpolation, the treatment of holds and the three defects the result names.

## @evidence contracts/development/implementation.md#principled-implementation

The archetype timed course's arithmetic is moved unchanged: three-point tangents limited by Fritsch and Carlson's monotone region, cubic Hermite pieces, a five-point Gauss-Legendre arc table on sixteen pieces per interval and a safeguarded Newton inverse. It now also reads the cubic's constant jerk for the curvature rate and compares one-sided curvatures at interior knots to publish where a C1 Hermite path steps in curvature.

## @evidence contracts/development/implementation.md#efficient-algorithms

The arc table and the bend scan are built once at planning; a state read costs one interval search, one cubic evaluation and one partial quadrature of at most one piece.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.GAUSS

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the rule, its exactness and why a reader measuring another curve along a timed course uses it with `PIECES`.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.PIECES

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what the count cuts and which tables use it.
