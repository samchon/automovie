# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridTangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The derivative along the outer parameter pairs neighbouring rows and keeps every cross-path control. [differentiateBernsteinGrid](../../../src/internal/bernstein-polynomials/differentiateBernsteinGrid.ts) reads any grid and a chart factor, and a single row gives no derivative rows. Two calculations with unrelated inputs read it. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) differentiate a surface that they interpolate between measured sections, to read the station partials of its edges. Recovery draws open runs with them. The [bicubic atlas](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) differentiates patches with stated controls through its [jet reader](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts), to get vertex normals. Render [builds such geometry](../../../../render/src/internal/scene-assembly/buildGeometry.ts) from a model, and Recovery realizes its [tensor families](../../../../recovery/src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts).

[Line 35](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L35) recovers both physical end rates from a Hermite grid. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. R rows of C controls give (R − 1)C triples, which are scaled where they were subtracted. Subtracting into one grid and scaling into another allocates 2(R − 1)C triples for the same products. No mesh or mass is requested or built.
- Shape construction: Applied. The derivative of a tensor polynomial is again one, with one row less, so no samples are needed.
- Spatial queries: Not applicable. Neighbouring rows pair by index.
- Coupling: Applied. The degree and the chart factor are multiplied once for the whole grid, and each column stands alone.
- Numerical decisions: Not applicable. No sign is decided.
- Approximation: None is made. A coordinate has a rounded difference and a rounded product, and the factor itself one more rounding, so it lies within a relative 3u of the exact derivative control, with u = 2^-53, unless it leaves the normal range. The control with separate grids performs the same operations and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns new rows and keeps nothing. A source row enters two differences at most, so an edit changes just these and an undo restores them. Nothing is prepared inside, because every difference is part of the result. The curve grid differentiates the grid of an interval once per path span and reads it for all edge rows of that interval. The atlas differentiates each patch once and reads it for all rows of vertices.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The outer parameter selects a complete cross-path polynomial of any grid. [evaluateBernsteinGrid](../../../src/internal/bernstein-polynomials/evaluateBernsteinGrid.ts) branches on the number of rows and on the two ends only. Production calculations with unrelated inputs use it. The [jet reader](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts) of the bicubic atlas reads the points and rates of each row of vertices. [compileRecoveryImageLoft](../../../../recovery/src/internal/loft-compilation/compileRecoveryImageLoft.ts) reads the curve of an elliptic loft patch at a height, for its sections and its meridians. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) read the path of each mesh row between two measured sections, and the rate across the paths from a grid with one row less.

[Line 12](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L12) counts the row reads for one to sixteen rows. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#reads only the requested grid rows and reproduces affine paths at any degree`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An end copies the C controls of one row, where the full reduction spends R(R − 1)/2 blends on each. Four rows go through the cubic reader and allocate only the result besides four references per column. Other row counts share one column of R triples, where a fresh column for each control allocates RC. No mesh or mass is requested or built.
- Shape construction: Applied. The result is the exact cross-path polynomial at that phase, so no samples are fitted.
- Spatial queries: Not applicable. The caller supplies the phase.
- Coupling: Applied. The columns share the phase and are reduced separately.
- Numerical decisions: Reviewed. The only decision is the overflow test of [mixCoordinate](../../../src/internal/curve/engineCurveMath64/mixCoordinate.ts), which then weighs the two ends separately.
- Approximation: None is made in real arithmetic. For a phase in [0, 1] and coordinates up to M, a blend adds at most 5Mu with u = 2^-53, so a control is within 5(R − 1)Mu to first order. The cubic reader runs the blends of the general column in the same order and returns the same bits. Reducing the other direction first is the independent control and has the same limit in real arithmetic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The scratch column lives in one call, and each answer is copied out before the next column overwrites it. The function keeps nothing, so an edited row acts on the next read and an undo restores it. The image loft keeps the polynomial of each patch and height for its request. All columns of a section, and the meridians that cross it, read that one polynomial. The curve grid reads each mesh row once per path span and evaluates every sample of the span from it. The atlas keeps the two rows of each `v` until its patch is finished.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two end paths, their physical rates and a length give the grid of four rows that has these positions and rates at its ends. This constructs a curve surface piece in binary64. [prepareBernsteinHermiteGrid](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) reads the four paths and the length only.

The paths may have different degrees and are raised to the highest one. Two surfaces with different rules are built from it. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) join sections with rates of the PCHIP law, and Recovery draws open runs with them. [Local Hermite fields](../../../src/internal/local-hermite-field/prepareLocalHermiteField.ts) join separately cut paths with rates of a quadratic through three stations. The rates are inputs, so neither rule enters the function.

[Line 35](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L35) joins paths of unequal degree at three scales, recovers their positions and rates, and joins parallel straight paths. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#keeps the end rates of a linear grid over the smallest station width`

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. C controls of equal degree take 4C triples, the size of the result. Elevating the ends again for the two handles would copy 2C more. No mesh or mass is requested or built.
- Shape construction: Applied. The four rows state the position and the rate at both ends exactly, so no interior is fitted.
- Spatial queries: Not applicable. The common chart pairs the controls by index.
- Coupling: Applied. A handle reads one end path and one rate path. Nothing is solved.
- Numerical decisions: Applied. A length of 2^-1074 lost both handles when divided by three before multiplication by 3 × 2^1000. The public linear grid case returned duplicated endpoints. When the third falls below the normal range, [shortHermiteHandle](../../../src/internal/curve/engineCurveMath64/shortHermiteHandle.ts) multiplies the signed length by each aligned rate before dividing. The same case then passed with both columns exactly spaced by 2^-74.
- Approximation: None is made in real arithmetic. An end row is the copied path, or its elevation by D − d degrees with the error 4(D − d)Mu, where M is its largest coordinate and u = 2^-53. With h = |rate|·length/3 the two operations for the offset and the addition contribute at most 2hu + (M + h)u to first order for normal results. For subnormal results each rounding contributes at most half the smallest positive binary64 value in its own units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each end path is raised once and serves its own row and its handle. The rows are new, so no edit of the grid reaches a path, and nothing outlives the call. Editing one end changes its two rows alone, and an undo restores them. Both owners build a cell once and read it at every sample.

- satisfied: true
