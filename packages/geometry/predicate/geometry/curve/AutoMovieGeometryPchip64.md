# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared scalar curve gives its value or its rate at one coordinate. The [constructor](../../../src/internal/curve-interpolation/preparePchipSplinePowers.ts) takes stations, values and optional slopes, and [readPchipSplineAt](../../../src/internal/curve-interpolation/readPchipSplineAt.ts) refuses a coordinate outside them. The callers share nothing but that. Geometry maps the arc length of a [loft path](../../../src/internal/loft-solid/prepareLoftCurves.ts) to turns. Human reads the breadth of the bony wall of a [nose](../../../../human/src/internal/profile-loft/face/drawHumanNose.ts), the stations of [head sections](../../../../human/src/internal/profile-loft/face/prepareHumanHeadSections.ts), the border of a [jaw](../../../../human/src/internal/profile-loft/face/borderHumanJaw.ts) and the hold of a [lid](../../../../human/src/internal/profile-loft/face/sketchHumanLidStrip.ts). No unit or part enters the class.

[Line 16](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L16) reads values beyond an overflowing product. A later case checks lines and flat steps at three scales, the choice at a knot and both refusals. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#recovers finite endpoint values across an overflowing Horner product`

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#evaluates monotone and non-monotone splines across scales and chooses the right knot interval`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A read evaluates one polynomial of the requested order in Horner form. Reading value and rate together would add a second one that the caller did not ask for. A coordinate outside the stations costs two comparisons. No mesh or mass is requested or built.
- Shape construction: Applied. The curve is held as one cubic per interval, so no samples are kept.
- Spatial queries: Applied. The interval is found by bisection in about log2(n) reads, where a scan takes up to n. An inner station belongs to the interval on its right.
- Coupling: Applied. After preparation only one interval contributes. The slopes are explicit, so nothing is solved.
- Numerical decisions: Applied. The range and the interval are decided by exact comparisons. If a Horner product overflows, [evaluatePchipPowers](../../../src/internal/curve-interpolation/evaluatePchipPowers.ts) repeats the sum with exact fractions, and only that case pays for them.
- Approximation: None is made in real arithmetic. Let S be the largest of the secant and the two slopes of an interval, w its width, V its largest value and u = 2^-53. A value is then within about 150uSw + 2uV and a rate within about 300uS of the cubic through the same slopes, to first order in the normal range. The Hermite basis over the same data is the independent control and has the same limit in real arithmetic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The constructor copies the stations and prepares the powers once. Every read uses them, so a second probe repeats no slope. A direct read would form up to three secants and two slopes each time, so preparing pays once the reads are about as many as the intervals. The callers read dense stations or bearings from few knots. Human holds curves of constant data once per module. The snapshot is frozen, so an edited input needs a new curve and never changes an old one.

Values that are always read together over the same stations belong in `AutoMovieGeometryPchipField64`, which searches the interval once. The nose and the face rows of the head sections use it. The neck and the vault keep one scalar curve per meridian, because their search can reject a station after one of them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Increasing stations and one value at each give the shape-preserving slope at each. [resolvePchipStationSlopes](../../../src/internal/curve-interpolation/resolvePchipStationSlopes.ts) refuses unequal counts and stations that do not increase. Human reads the tangent of a cheek beside the [nose](../../../../human/src/internal/profile-loft/face/drawHumanNose.ts) from three points in millimetres. It also reads the slopes of [head sections](../../../../human/src/internal/profile-loft/face/prepareHumanHeadSections.ts) over bearings and then levels their ends. The two uses need one law, and the function names neither.

[Line 7](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L7) checks a difference that overflows. A later case checks two stations, a turn and the refusals. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#retains finite slopes when widths are subnormal or endpoint differences overflow`

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#resolves scalar slopes, secant slopes and 3D field slopes and refuses invalid inputs`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n stations take n value reads, n − 1 widths and n − 1 secants. Taking each difference on its own reads 2(n − 1) values. No mesh or mass is requested or built.
- Shape construction: Applied. Slopes are returned without a curve or samples.
- Spatial queries: Not applicable. The stations are already in order.
- Coupling: Applied. An inner slope reads two secants and an end slope the nearest two. Nothing is solved.
- Numerical decisions: Applied. A slope is zero where the secants change sign, and binary64 keeps the sign of a difference. An overflowing difference is formed from halves, and a secant that no binary64 number holds is refused.
- Approximation: The PCHIP law is the requested one. With u = 2^-53 an inner slope is within a relative 11u of it. An end slope is within 10u(2|m0| + |m1|) of it, where m0 and m1 are its secants, in the normal range. The control that measures both neighbours at every station returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each width and secant is measured once and carried to the next station. Nothing outlives the call, so an edited value or its undo is calculated afresh.

The head sections change the two end slopes and hand the row to the constructor. The slopes are not calculated again. The constructor measures the few widths and secants of a course a second time, once per drawing of a head, because the slopes do not contain them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fromSecants

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Interval widths and secants give the slope at every station. [resolvePchipSlopes](../../../src/internal/curve-interpolation/resolvePchipSlopes.ts) refuses unequal counts and widths that are not positive. Kinematics has mean rates instead of samples in both of its uses. [bendStretched](../../../../kinematics/src/internal/span-correcting/bendStretched.ts) asks for the rate of a bend between two known mean rates. [boundContactRates](../../../../kinematics/src/internal/span-correcting/boundContactRates.ts) asks for the rate of a coordinate at a contact release. The scalar curves, the prepared fields and the curve grid read the same kernel.

[Line 49](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L49) counts reads and checks widths of 1e308. The case passed locally.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#Scale extreme PCHIP widths and avoid overwriting a zero filled slope array`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n intervals take one read of each width and secant, 2n in all, where reading both neighbours per station takes about 4n. Equal secants and a change of sign skip the quotient. No mesh or mass is requested or built.
- Shape construction: Applied. Rates come directly from the given interval data, so no positions are summed up and differenced again.
- Spatial queries: Not applicable. Widths and secants pair by index.
- Coupling: Applied. Each slope depends on two intervals only. Nothing is solved.
- Numerical decisions: Applied. Signs are read from the given secants without a tolerance. Very large and very small widths or secants are scaled by their common factor before the quotient, so a representable slope neither overflows nor vanishes.
- Approximation: The PCHIP law is the requested one. All terms of an inner mean have one sign, so with u = 2^-53 the slope is within a relative 6u of the law. An end slope is within 7u(2|m0| + |m1|) of it, where m0 and m1 are its secants, in the normal range. The control that reads both neighbours returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller that already has secants does not measure them again. Internal callers may pass the array that receives the slopes, and every entry of it is written. Nothing else is kept, so an edited secant or its undo acts on the next call. Both callers in Kinematics ask once for each joint of two intervals.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Increasing stations and a row of points at each give a slope for every component of every point. This is the binary64 slope rule of a surface or a path through measured rows. [resolvePchipFieldSlopes](../../../src/internal/curve-interpolation/resolvePchipFieldSlopes.ts) checks the rows and passes them to a [row solver](../../../src/internal/curve-interpolation/resolvePchipRowSlopes.ts), which the curve grid reads directly because its widths are admitted already.

The number of stations and of points per row is free. A component turns or stays flat on its own, so no frame is preferred and no row is special. The checks concern the order of the stations and equal rows of three components.

[Line 137](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L137) compares two unrelated points at uneven stations with the scalar rule, component by component. [Line 25](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L25) counts the reads of tables of two sizes. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#resolves scalar slopes, secant slopes and 3D field slopes and refuses invalid inputs`

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#shares field work across components and visits each input coordinate once`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n stations with C nodes read 3Cn components and measure n − 1 widths. Separate components measure the widths 3C times. No mesh or mass is requested or built.
- Shape construction: Applied. Slopes are returned without a surface.
- Spatial queries: Not applicable. Rows follow their station order.
- Coupling: Applied. Components share the widths only, and a turn in one leaves the others unchanged.
- Numerical decisions: Applied. The sign tests read differences whose sign binary64 keeps. The first secant that no binary64 number holds stops the calculation.
- Approximation: The PCHIP law is the requested one. With u = 2^-53 an inner slope is within a relative 11u of it. An end slope is within 10u(2|m0| + |m1|) of it, where m0 and m1 are its secants, in the normal range. Separate scalar series return the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Two rows of station length serve all components in turn, and every secant is used by both of its stations. Nothing outlives the call. An edited component changes the slopes that read it, and an undo restores them.

- satisfied: true
