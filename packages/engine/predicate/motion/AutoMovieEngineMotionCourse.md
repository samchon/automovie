# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.plan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc lists every defect the result names, with the reachable range, the longest transition that fits and the jerk cap's conditions, and the namespace JSDoc explains the speed profile, the jerk cap, the clothoid legs, `transition`, the Bloss easement, the published steps and easements and the bit-identity of courses that use none of them.

## @evidence contracts/development/implementation.md#principled-implementation

The legs are laid by the archetype course's moved arithmetic: arcs and straights in their closed forms, grades through the exact-ratio fallback, speeds by the engine's `speedProfile`, so a course without clothoids keeps its bits (the archetype ride tests pass unchanged). A clothoid row's place is the integral of `(sin θ, cos θ)` with `θ` quadratic in distance, cut into pieces of at most half a radian of heading change and summed by ten-point Gauss-Legendre (Abramowitz and Stegun 25.4.30), whose error on so short a piece is below a double's precision; the test checks it against the Fresnel power series. A transition takes half its length from each leg beside a curvature step and joins them through the mean curvature, so curvature is continuous, leg lengths are kept and, between straights and turns, the total heading change too.

A Bloss easement runs curvature on `3t² − 2t³` of its share, the 1936 railway transition whose offset is a fifth-degree parabola, so its rate `6t(1 − t) Δκ / L` is 0 at both ends and continuous. Its heading is the closed-form integral `κa s + Δκ L (t³ − t⁴/2)`, so its total turn is the clothoid's `(κa + κb) L / 2` and legs keep their headings. A transition's two halves are the two halves of one easement, each carrying its offset, so the rate is continuous at the join. Its place is integrated by the same pieces and quadrature, the integrand still entire. The clothoid keeps its original sum order, and a dump of every state, instant, bend, step, knot and easement of transition, clothoid, paused, flying-start and timed courses is byte-identical before and after.

A jerk cap averages the trapezoid profile's distance over the trailing window `τ = Δa / j`, `Δa` the profile's greatest acceleration step, at rest before and after. This is the moving-average FIR filter of jerk-limited trajectory generation (Besset and Béarée, Control Engineering Practice 66, 2017), which has unit gain and so keeps every distance. Acceleration then ramps linearly over `τ` at each step, at a jerk of at most the cap. Distance is the difference of the profile's distance integral across the window, a cubic per phase prefixed once. The entity still sets off at the course's start, so a departure from rest keeps its second, and comes to rest exactly `τ` after the trapezoid would, which `when` returns exactly instead of searching a cubic approach. Instants, bends and steps are read again on the averaged motion, and the knots gain each knot shifted by `τ`. A moving start or end would set the entity off late or overrun its end, and a pause shorter than `τ` would never come to rest, so all three are refused.

Defects are raised where they are found and returned as one `IFailure`.

## @evidence contracts/development/implementation.md#efficient-algorithms

Planning lays each row once, places each clothoid or Bloss piece once, lays the speed profile once and, for a jerk cap, prefixes its distance integral once per phase. A state read is a binary search over rows, a closed-form arc or straight, or one ten-point quadrature within one piece, and one profile read, or two profile reads and two integral lookups under a jerk cap. `when` under a jerk cap is one bisection to binary64 on the monotone averaged distance, or a closed form at a resting distance. Plans retain only their rows, pieces, profile and integral prefix.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.timed

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the interpolation, the treatment of holds and the three defects the result names.

## @evidence contracts/development/implementation.md#principled-implementation

The archetype timed course's arithmetic is moved unchanged: three-point tangents limited by Fritsch and Carlson's monotone region, cubic Hermite pieces, a five-point Gauss-Legendre arc table on sixteen pieces per interval and a safeguarded Newton inverse. It now also reads the cubic's constant jerk for the curvature rate, its second rate (the quotient rule on `κ = (a × v)_y / g³` carried one derivative further, every term closed form) and the jerk along the path, `((a · a) + (v · j)) / v − (v · a)² / v³`, which the test holds to central differences of the published states, and compares one-sided curvatures at interior knots to publish where a C1 Hermite path steps in curvature.

## @evidence contracts/development/implementation.md#efficient-algorithms

The arc table and the bend scan are built once at planning; a state read costs one interval search, one cubic evaluation and one partial quadrature of at most one piece.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.GAUSS

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the rule, its exactness and why a reader measuring another curve along a timed course uses it with `PIECES`.

# src/motion/AutoMovieEngineMotionCourse.ts#AutoMovieEngineMotionCourse.PIECES

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what the count cuts and which tables use it.
