# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two triples in one chart give their sum. [add](../../../src/internal/curve/engineCurveMath64/add.ts) forwards the shared solid vector sum. Recovery adds handles and residuals of a [fitted polyline](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts) with it, and Geometry adds steps while it [projects points on implicit surfaces](../../../src/internal/curve/engineCurve/evaluateImplicitProjection64.ts). Neither use enters the function.

[Line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21) checks signed sums at three scales. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three additions fill one new triple. Copying an operand before adding writes a second one. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one vector.
- Spatial queries: Not applicable. Components pair by index.
- Coupling: Applied. The components are independent.
- Numerical decisions: Not applicable. No sign is decided, and an overflowing sum stays infinite for the caller.
- Approximation: None is made. Each component is the exact sum rounded once, as in the componentwise control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three additions cost less than any lookup, so nothing is prepared or kept. The result is a new triple. An edit of an operand reaches only the next sum, and an undo restores it.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.angular

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Points around a loop and one width per point give one handle per point. [angular](../../../src/internal/curve/engineCurveMath64/angular.ts) refuses unequal counts, widths that are not positive and secants outside binary64. This is the binary64 slope rule of a closed curve, and `spans` turns its handles into cubics.

The slope law is [resolvePchipPeriodicRowSlopes](../../../src/internal/curve-interpolation/resolvePchipPeriodicRowSlopes.ts). Here it runs over the points of one loop, and in the [periodic curve grid](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) over whole sections around an axis. A handle is a third of a slope, the share that a cubic Bézier span needs. No point of the loop is treated as its first one, and the widths carry any unit.

[Line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182) builds a loop in space with uneven widths and compares the rates on both sides of every joint. The [internal cases](../../../src/internal/curve/engineCurveMath64/angular.test.ts) read the handles of two other loops by hand, start one of them at other points, count the reads against a repeated loop and check the refusals. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A loop of n points takes 3n secants and 3n slopes. Repeating the loop on both sides, so that the open solver can run, takes three times as many and drops two thirds of them. No mesh or mass is requested or built.
- Shape construction: Applied. A handle per point fixes the cyclic cubic without samples.
- Spatial queries: Not applicable. Neighbours follow from the index.
- Coupling: Applied. A slope is an explicit formula of two secants, so nothing is solved. The closing secant is measured once and serves the first and the last point.
- Numerical decisions: Applied. A slope is zero when its secants have opposite signs. Binary64 subtraction keeps the sign of a difference, so this decision is exact unless the division underflows.
- Approximation: The PCHIP law is the requested one, not an approximation of a known curve. All sums in the harmonic mean have one sign, so a slope lies within a relative 8u of the law and a handle within 9u, with u = 2^-53, in the normal range. The control with repeated rows computes the same formula. It can differ by the rounding of the phases it adds up.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every secant is carried from one point to the next and used twice. The function keeps nothing between calls. A changed point or width acts on the next call, and an undo restores all handles.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.clone

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Three components give a triple that the caller owns. [clone](../../../src/internal/curve/engineCurveMath64/clone.ts) detaches the results of subdivision, elevation and curve grids from their inputs. Recovery detaches the end data of [saved Hermite spans](../../../../recovery/src/internal/curve-conversion/convertRecoveryCurve.ts) with the public function. The copy carries no meaning of its own.

[Line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21) compares a copy with its source and their identities. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three reads fill one triple. Spreading a longer row copies every entry. No mesh or mass is requested or built.
- Shape construction: Not applicable. No shape is made.
- Spatial queries: Not applicable. The three indices are fixed.
- Coupling: Not applicable. The components are independent.
- Numerical decisions: Not applicable. Nothing is computed or compared.
- Approximation: None is made. The bits are those of the source, including a negative zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A copy exists to separate two owners, so sharing it would defeat its purpose. Callers that only read pass their triple on. Recovery formerly copied four triples before the Hermite conversion copied its ends again. The conversion now accepts read-only triples, and those copies are gone. An edit or undo of the source never reaches an earlier copy.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.cubic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Four controls and a parameter give one point. [cubic](../../../src/internal/curve/engineCurveMath64/cubic.ts) reads each coordinate with [evaluateCubicScalar](../../../src/internal/bernstein-polynomials/evaluateCubicScalar.ts). The same reader serves general polynomial values and grid rows. In Geometry the function reads the vertices of [curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) and the points and rates of [bicubic patches](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts). Human draws [skin creases](../../../../human/src/internal/skin-relief/layHumanWrinkleCurves.ts) as cubic spans with it. The function reads controls only.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) compares both ends with the Hermite data and inner points with the split curves. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An inner point takes six blends per coordinate and allocates the result only. The general reduction runs the same blends and copies four triples first. An end takes no blend. No mesh or mass is requested or built.
- Shape construction: Applied. The point lies on the polynomial itself, so no samples are needed.
- Spatial queries: Not applicable. The caller supplies the parameter.
- Coupling: Applied. The coordinates share the parameter only.
- Numerical decisions: Reviewed. The ends are recognised by exact comparison, and the only other decision is the overflow test of a blend.
- Approximation: None is made in real arithmetic. For coordinates up to M, a parameter in [0, 1] and u = 2^-53 a coordinate is within 15Mu to first order. The general reduction returns the same bits. The former sum of four weighted controls does not keep a constant coordinate exact, and this reduction does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every blend belongs to one parameter, so probes share nothing. A power basis would cost less per probe, but it loses the exact ends and constant coordinates. The crease drawer builds its span once and reads seventeen points from it. The function keeps nothing, so an edited control or its undo acts on the next read.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Four controls, a parameter and a chart width give the rate per chart unit. [derivative](../../../src/internal/curve/engineCurveMath64/derivative.ts) serves any cubic and any nonzero width. Two calculations with unrelated inputs read it. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) read the path partials of their edges over a phase width, and Recovery draws open runs with them. The [bicubic atlas](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) reads one tangent of each vertex normal through its [jet reader](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts) over a width of one. Render [builds such geometry](../../../../render/src/internal/scene-assembly/buildGeometry.ts) from a model, and Recovery realizes its [tensor families](../../../../recovery/src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts). Its end formula, [endpointDerivative](../../../src/internal/curve/engineCurveMath64/endpointDerivative.ts), is shared with the Hermite conversion.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) recovers both given end rates, and [line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182) compares the rates across the joints of a loop. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An end reads the two controls beside it instead of four. An inner rate prepares three weights once for all coordinates, where separate coordinates prepare nine. No mesh or mass is requested or built.
- Shape construction: Applied. The rate follows from the control differences without a derivative curve.
- Spatial queries: Not applicable. The caller supplies the parameter.
- Coupling: Applied. One factor of the width serves all three coordinates.
- Numerical decisions: Applied. An end quotient that overflows or vanishes is decided on a common dyadic grid with exact integers. All other quotients avoid that cost. An inner rate whose control difference overflows weighs the differences of halved controls instead. Two differences that overflow with opposite signs therefore still give a defined rate. An [internal case](../../../src/internal/curve/engineCurveMath64/derivative.test.ts) checks that rate against its exact value and passed locally.
- Approximation: None is made in real arithmetic. An end rate is within a relative 3u of the exact quotient, or correctly rounded on the exact path, with u = 2^-53. An inner rate is within 9u of three times the largest control difference over the width, in the normal range. Differencing nearby points instead would lose digits by cancellation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The weights and the factor live in one call, and nothing is kept. An edited control or width acts on the next call, and an undo restores the rate. The curve grid asks for one rate at each edge vertex and copies it to every edge that shares the vertex. The atlas asks for one rate per vertex and reads it from a row that it keeps for all vertices at the same height of the patch. The local Hermite field asks for one rate per station jet.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Stations and rows of triples give a slope for every component. [fieldSlopes](../../../src/internal/curve/engineCurveMath64/fieldSlopes.ts) forwards [resolvePchipFieldSlopes](../../../src/internal/curve-interpolation/resolvePchipFieldSlopes.ts), the kernel of `AutoMovieGeometryPchip64.fieldSlopes`. This binary64 rule offers the slopes of a whole row beside the vector and cubic operations that read them, and it adds nothing to the kernel.

A row may hold one point of a path or all controls of a section, and every component is treated alike. The only requirements are increasing stations, equal rows and three components per node.

[Line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182) compares both public names on one node at uneven stations with a turn. The [internal cases](../../../src/internal/curve-interpolation/resolvePchipFieldSlopes.test.ts) state the slopes of a straight path by hand and check the refusals. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The n − 1 widths are measured once for C nodes per row, where separate components measure 3C(n − 1). Each component reads its n samples once. No mesh or mass is requested or built.
- Shape construction: Applied. The slopes are returned without any curve or sample.
- Spatial queries: Not applicable. Rows follow their station order.
- Coupling: Applied. Components share widths only. Every slope is an explicit formula of the nearest secants.
- Numerical decisions: Applied. The sign tests of the slope law read differences whose sign binary64 keeps, and equal secants return unchanged.
- Approximation: The PCHIP law is the requested one. With u = 2^-53 an inner slope is within a relative 11u of it. An end slope is within 10u(2|m0| + |m1|) of it, where m0 and m1 are its secants, in the normal range. Separate scalar series run the same operations and return the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pair of station rows serves every component in turn, and each secant is used by both of its stations. Nothing outlives the call. An edited station changes the slopes that read it, and an undo restores them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two ends, their rates and a positive width give four controls. [hermite](../../../src/internal/curve/engineCurveMath64/hermite.ts) serves unrelated callers. Recovery converts [saved Hermite spans](../../../../recovery/src/internal/curve-conversion/readRecoveryBezierSpan.ts) in millimetres per phase unit. Human turns the three points of a [skin crease](../../../../human/src/internal/skin-relief/layHumanWrinkleCurves.ts) into a cubic over a unit chart. The function knows neither unit.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) converts at three scales and back. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#preserves opposite end rates on the smallest positive Hermite interval`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The four result triples are the only ones allocated at either width scale. Scaling each rate into a separate triple before adding it would allocate two more. No mesh or mass is requested or built.
- Shape construction: Applied. The controls state both ends and both rates exactly, so nothing is fitted.
- Spatial queries: Not applicable. The four inputs have fixed roles.
- Coupling: Applied. A third of the width serves both handles, and each end is otherwise independent.
- Numerical decisions: Applied. Below the normal range for a third of the width, [shortHermiteHandle](../../../src/internal/curve/engineCurveMath64/shortHermiteHandle.ts) forms the product before division. The opposite-rate case passed with both inner controls exactly 2^-74 above the ends of a quadratic arch over a width of 2^-1074.
- Approximation: None is made in real arithmetic. The ends are copied. With coordinates up to M, h = |rate|·width/3 and u = 2^-53 a handle is within 2hu + (M + h)u to first order. The control that scales first runs the same operations and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The inputs are read-only and the controls are new, so a caller needs no copy of its own. Recovery's four copies per span and its copies of line ends were removed with that change. Nothing outlives the call. An edited rate moves one handle on the next call, and an undo restores it.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.mix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two points and a parameter give a point of their line, also beyond them. [mix](../../../src/internal/curve/engineCurveMath64/mix.ts) serves unrelated callers. Human places [foot bones](../../../../human/src/internal/foot/foot-bones/humanFootBonesOf.ts) and [head joints](../../../../human/src/internal/head/head-joints/humanHeadJointsOf.ts) with it. Recovery places the inner controls of a [straight event line](../../../../recovery/src/internal/event-curves/createRecoveryEventLine.ts), and Geometry blends paths in ruled [local Hermite fields](../../../src/internal/local-hermite-field/prepareLocalHermiteField.ts). None of these meanings enters the function.

[Line 12](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L12) checks exact ends and a middle whose difference overflows. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#mix preserves endpoints and a finite midpoint across an overflowing difference`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three blends fill one triple, and an end is copied without a blend. Forming a difference, a product and a sum as vectors allocates three. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one point.
- Spatial queries: Not applicable. Both points are given.
- Coupling: Applied. The coordinates share the parameter only.
- Numerical decisions: Reviewed. Each coordinate tests its own difference for overflow and then weighs the two ends separately.
- Approximation: None is made in real arithmetic. For a parameter in [0, 1], coordinates up to M and u = 2^-53 a coordinate is within 5Mu to first order. Equal coordinates stay exact, which the weighted control does not ensure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A blend costs three operations per coordinate, so nothing is worth preparing. The operands are read-only and the result is new. An edited operand acts on the next call, and an undo restores the point.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One cubic and positive relative widths give consecutive cubics. [partition](../../../src/internal/curve/engineCurveMath64/partition.ts) refuses a width that is not positive and a share that vanishes from both sides. Two unrelated calculations use it. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) cut every section path at the knots of all sections, so that the pieces can be joined across stations. Recovery's [polyline fit](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts) cuts a candidate curve at the parameters of the measured points and bounds each piece against its chord. Both pass a cubic and widths and nothing about their purpose.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) divides a cubic by the widths 1, 2 and 1 in both blend orders, compares the cuts with the parent and tries invalid widths. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n widths take n − 1 shares and n − 1 splits. Restricting the parent to each interval takes 2(n − 1) reductions. A single width returns one copy. No mesh or mass is requested or built.
- Shape construction: Applied. Every part is the parent polynomial on its interval, so nothing is fitted.
- Spatial queries: Not applicable. The widths fix the order of the cuts.
- Coupling: Applied. Each cut works on the rest that the previous one left, so its share refers to the widths still ahead. All shares come from one backward sum.
- Numerical decisions: Applied. A share that rounds to one is measured from the far end instead, which keeps a short last interval. Only a share of zero from the nearer side is refused.
- Approximation: None is made in real arithmetic. All summed widths are positive, so a share is within a relative 2nu, with u = 2^-53. A cubic with coordinates up to M then moves by at most 12nMu at a cut, and the split adds 15Mu. After n − 1 cuts the error is at most (n − 1)(15 + 12n)Mu to first order. Subtracting the first widths from a total instead can erase all the later ones.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rest of each cut is the input of the next, so no interval is reduced twice. Seams are copied and no part shares storage. Nothing outlives the call, and an edited width or its undo is calculated afresh. The curve grid divides each span of a path once per request and reads the pieces for all stations. The polyline fit divides each candidate curve once per error bound.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A triple and a factor give the scaled triple. [scale](../../../src/internal/curve/engineCurveMath64/scale.ts) forwards the shared solid vector product. Recovery scales directions and handles of a [fitted polyline](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts). Geometry scales [polynomial coefficients](../../../src/internal/bernstein-polynomials/scaleBernsteinVector.ts), [atlas jets](../../../src/internal/curve/engineCurve/bicubicAtlasVertex64.ts) and [local Hermite samples](../../../src/internal/curve/engineCurve/tessellateLocalHermite64.ts). The factor's meaning stays with them.

[Line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21) scales by a negative factor at three sizes. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three products fill one triple. A diagonal matrix takes nine products and six sums. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one vector.
- Spatial queries: Not applicable. Nothing is searched.
- Coupling: Applied. The components share the factor only.
- Numerical decisions: Not applicable. No sign is decided, and an overflowing product stays infinite for the caller.
- Approximation: None is made. Each component is the exact product rounded once, as in the componentwise control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three products cost less than any lookup, so nothing is kept. The result is new. An edited factor or triple acts on the next call, and an undo restores the product.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Increasing stations and one value at each give a slope at each. [slopes](../../../src/internal/curve/engineCurveMath64/slopes.ts) forwards [resolvePchipStationSlopes](../../../src/internal/curve-interpolation/resolvePchipStationSlopes.ts), the kernel of `AutoMovieGeometryPchip64.slopes`. Through that name Human reads the tangent of a cheek beside the [nose](../../../../human/src/internal/profile-loft/face/drawHumanNose.ts) and the slopes of its [head sections](../../../../human/src/internal/profile-loft/face/prepareHumanHeadSections.ts), one in millimetres and one over bearings. The kernel knows stations and values only.

[Line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182) checks that both public names agree on uneven stations with a turn. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n stations take n − 1 widths and n − 1 secants. Measuring both neighbours at every inner station takes 2(n − 2) of each besides the ends. No mesh or mass is requested or built.
- Shape construction: Applied. The slopes are returned without a curve.
- Spatial queries: Not applicable. The stations are already in order.
- Coupling: Applied. An inner slope reads its two secants and an end slope the nearest two. Nothing is solved.
- Numerical decisions: Applied. The slope is zero where the secants change sign. Binary64 keeps the sign of the differences, so no tolerance is needed.
- Approximation: The PCHIP law is the requested one. With u = 2^-53 an inner slope is within a relative 11u of it. An end slope is within 10u(2|m0| + |m1|) of it, where m0 and m1 are its secants, in the normal range. The control that measures every secant twice returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Widths and secants live for one pass, and each is carried to the next station instead of being read again. The result is a new row. An edited value changes the slopes that read it, and an undo restores them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.spans

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Points of a loop, one handle at each and one width per span give the closed cubic path. [spans](../../../src/internal/curve/engineCurveMath64/spans.ts) constructs this curve in binary64 from the three rows alone.

The handles are inputs, so the function serves any slope rule. The handles of `angular` give a loop through measured points. [generateSupportCurve64](../../../src/internal/curve/engineCurve/generateSupportCurve64.ts) closes a curve stated by harmonics with it, from exact tangents. Neither rule enters the function, which has no threshold.

[Line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182) checks position and rate at every joint of an uneven loop in space. The [internal case](../../../src/internal/curve/engineCurveMath64/spans.test.ts) states every control of a triangle with other handles by hand. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n spans take 4n triples, the size of the result. Scaling the two handles of every span first allocates 2n more. No mesh or mass is requested or built.
- Shape construction: Applied. Points and handles fix the path, so nothing is sampled.
- Spatial queries: Not applicable. Neighbours follow from the index.
- Coupling: Applied. One handle per point serves the span before and the span after it, each with its own width.
- Numerical decisions: Not applicable. No sign is decided.
- Approximation: None is made in real arithmetic. Joint positions are copies and agree exactly. With coordinates up to M, an offset up to h and u = 2^-53 a control is within hu + (M + h)u to first order. The control that scales first returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each handle is supplied once and read by both spans at its point. Every span owns its ends. Nothing is kept, so an edited handle changes its two spans on the next call and an undo restores them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A cubic and a parameter give two cubics. [split](../../../src/internal/curve/engineCurveMath64/split.ts) makes every cut of [partition](../../../src/internal/curve/engineCurveMath64/partition.ts). Through it the function cuts the sections of [curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) at common knots and the candidate curves of Recovery's [polyline fit](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts) at measured points. Both use the affine blend order. The other order gives the same curve, and the request chooses.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) compares both halves with the parent in both orders and at three scales. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Six blends of a triple give both halves, and separate halves take twelve. No mesh or mass is requested or built.
- Shape construction: Applied. Both halves are the parent polynomial in real arithmetic.
- Spatial queries: Not applicable. The caller supplies the parameter.
- Coupling: Applied. Each level reads the level before it, and the last blend is the seam of both halves.
- Numerical decisions: Not applicable. No sign is decided.
- Approximation: None is made in real arithmetic. For coordinates up to M, a parameter in [0, 1] and u = 2^-53 a control is within 15Mu to first order in either blend order. Separate triangles run the same blends and return the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both halves use every blend of the triangle, and the seam is copied so that neither owns the other's point. Nothing outlives the call. An edited control or its undo acts on the next split.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two triples in one chart give their directed difference. [sub](../../../src/internal/curve/engineCurveMath64/sub.ts) forwards the shared [solid vector difference](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), which face, garment and solid calculations read as well. Recovery measures the chords and residuals of a [fitted polyline](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts) with the public function. No meaning of the difference enters it.

[Line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21) checks signed differences at three scales. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three subtractions fill one triple. Negating the second operand and adding it writes another triple and takes six operations. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one vector.
- Spatial queries: Not applicable. Components pair by index.
- Coupling: Applied. The components are independent.
- Numerical decisions: Not applicable. No sign is decided. Binary64 subtraction keeps the sign of the exact difference for callers that read it.
- Approximation: None is made. Each component is the exact difference rounded once, as in the componentwise control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three subtractions cost less than any lookup, so nothing is kept. The result is new. An edited operand acts on the next call, and an undo restores the difference.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.toHermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Four controls and a positive width give both ends and their rates. [toHermite](../../../src/internal/curve/engineCurveMath64/toHermite.ts) refuses another number of controls and a rate that binary64 cannot hold. Recovery's [curve conversion](../../../../recovery/src/internal/curve-conversion/convertRecoveryCurve.ts) passes two different requests on to it. Observations of [sections](../../../../recovery/src/internal/mesh-observations/observeRecoverySections.ts) and [polylines](../../../../recovery/src/internal/polyline-fitting/observeRecoveryPolyline.ts) return their fitted curves in Hermite form when the user asks for that format. The [binding of saved fits](../../../../recovery/src/internal/section-connectivity/bindRecoverySavedFits.ts) reads the position and rate at both ends of each saved span as its end records. The function knows neither the format option nor the binding.

[Line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69) recovers given Hermite data at three scales and tries invalid widths and counts. The case passed locally.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each rate reads the two controls beside its end, where the general rate reads four and prepares three weights. Four triples are allocated, the size of the result. No mesh or mass is requested or built.
- Shape construction: Applied. The basis change is exact in real arithmetic, so nothing is sampled.
- Spatial queries: Not applicable. The controls have fixed roles.
- Coupling: Applied. The two ends share the width only.
- Numerical decisions: Applied. Equal controls give a zero rate at once. A quotient that overflows or vanishes is decided with exact integers on a common dyadic grid, and only that case pays for them.
- Approximation: None is made in real arithmetic. A rate is within a relative 3u of the exact quotient in the normal range, with u = 2^-53, and correctly rounded on the exact path. A rate that binary64 cannot hold is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result owns its triples, and the call keeps nothing. The converter calls it once for every Bernstein span and copies spans that are already in Hermite form. An edited control or width acts on the next call, and an undo restores the record.

- satisfied: true
