# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared closed cubic gives its value at any angle. [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) supplies the reader to two unrelated Human owners. [The outline of a tooth crown](../../../../human/src/internal/head/mouth-construction/readHumanCrownSketch.ts) reads it at fixed parts of a turn. [The lines of an ear](../../../../human/src/internal/profile-loft/face/shapeHumanEar.ts) read it at the turns that their form asks for.

[Line 74](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L74) compares the reader with an independent elimination and after a thousand turns. The case passed locally.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#matches an independent cyclic tridiagonal solve, also at extreme phases`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A read reduces the angle, divides once and evaluates one cubic. Its work does not grow with the number of values. No mesh or mass is requested or built.
- Shape construction: Applied. One value comes from the cubic of its step without samples.
- Spatial queries: Applied. Equal steps give the cubic by one division. A bisection over m knots would read about log2(m) of them.
- Coupling: Applied. The curvatures were coupled during preparation, so a read uses the two at the ends of its step.
- Numerical decisions: Applied. The angle is reduced to one turn first, and a quotient that rounds to m stays in the last step. A step chosen one place beside its joint reads the neighbouring cubic at its end, where both have the same value, slope and curvature.
- Approximation: None is made in real arithmetic beyond the reduction of the angle by the binary64 turn. The seven rounded operations of a read add at most about 7u(Y + S·h + M·h² + M·h²/3), with Y, S and M the largest value, slope and half curvature, h the step and u = 2^-53. The preparation's own bound is judged at the function that prepares it. The distance from a function that the values sample is not claimed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every read uses the values, curvatures and slopes that one preparation formed, and none reads the caller's samples again. Successive angles are independent, so nothing is retained between them. An edited sample needs a new preparation, and the old reader keeps its answers.

- satisfied: true

# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.range

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared closed cubic gives a lower and an upper bound that hold for its reader at every angle. This is certified binary64 math over values at equal steps. [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) encloses the reader that it returned itself, so the bounds include the rounding of a read.

The function knows only numbers, not what they measure. The curve can pass beyond its samples between two of them, so the largest sample would be no bound. Fewer than three values determine no closed cubic, and the request throws for them. That limit and every margin follow from the cubic and from binary64.

[Line 7](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L7) compares the range with readings of cycles of eight and sixteen values. [Line 38](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L38) does so for an unrelated cycle of six at three scales and refuses two values. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#one cyclic solve serves all phases and one frozen enclosure across edits`

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#interpolates periodic samples across scales, wraps modulo 2pi and encloses its range outward`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The first request encloses each of the m steps once, and later ones return the same pair. A caller that never asks for it does none of this work. No mesh or mass is requested or built.
- Shape construction: Applied. The bounds come from the coefficients of each cubic and not from a sampled outline, whose largest sample could miss the extremum between two samples.
- Spatial queries: Not applicable. Every step can hold the extremum, so all are visited.
- Coupling: Applied. Each step uses the curvatures and slopes that the reader uses. The steps are enclosed separately and their bounds united.
- Numerical decisions: Applied. [enclosePeriodicCubicSpan](../../../src/internal/periodic-cubic/enclosePeriodicCubicSpan.ts) converts each cubic to four Bernstein values in outward arithmetic, whose hull holds the cubic. [periodicCubicCell](../../../src/internal/periodic-cubic/periodicCubicCell.ts) widens each step to every angle that rounding can send into it, and [periodicCubicAllowance](../../../src/internal/periodic-cubic/periodicCubicAllowance.ts) adds the rounding of a read. A bound that cannot be formed throws.
- Approximation: Applied. The bounds are safe and not tight. Over one step the hull exceeds the true range by at most the distance of the inner Bernstein values from the curve, which falls with the square of the step for the same function.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared object keeps the frozen pair after the first request, since the cubic it encloses cannot change. A failure is not kept and leaves the value reader usable. An edited sample needs a new preparation, whose range is its own.

- satisfied: true
