# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridTangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The outer derivative retains the entire cross-path polynomial at each longitudinal interval. One row has no derivative rows.

Source and cases include [AutoMovieGeometryBernsteinGrid64.gridTangent](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts), [differentiateBernsteinGrid](../../../src/internal/bernstein-polynomials/differentiateBernsteinGrid.ts) and [AutoMovieGeometryBernsteinGrid64.test.ts, line 35](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L35).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For R rows of C controls the result owns (R−1)C triples. Scale the owned differences in place. Mapping them to separate scaled rows would allocate another (R−1)C triples. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The outer derivative retains each cross-path column and reduces the outer degree by one.
- Spatial queries: Consecutive rows are paired by index without geometric selection.
- Coupling: Each column differentiates independently. A constant outer row gives the zero path.
- Numerical decisions: Use the mixed-degree Hermite grid with reciprocal chart length to recover the physical derivatives at both ends. Check the empty derivative of a single row.
- Approximation: Compare with differentiating the tensor polynomial before substitution in either parameter.

The work comparison for `gridTangent` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the new differences are writable. Probe the input after changing a derivative coefficient and compare adjacent derivative rows after a source-row edit and undo. Current evidence does not establish the full reuse and invalidation comparison for `gridTangent`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The outer parameter selects a complete cross-path row for an affine grid or a higher-degree field.

Source and cases include [AutoMovieGeometryBernsteinGrid64.gridValue](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts), [evaluateBernsteinGrid](../../../src/internal/bernstein-polynomials/evaluateBernsteinGrid.ts) and [AutoMovieGeometryBernsteinGrid64.test.ts, line 12](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L12).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#reads only the requested grid rows and reproduces affine paths at any degree`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An endpoint reads C triples. An interior sample reads RC triples and uses one R-triple scratch column rather than allocating R triples for each of C columns. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Evaluation collapses the outer direction and retains a whole cross-path control row.
- Spatial queries: The grid’s row order determines the reduction, without a spatial hierarchy.
- Coupling: A shared parameter reduces each column. Adjacent columns need no common solve.
- Numerical decisions: The public affine grid predicts the middle coordinate t(R−1) for 1, 4, 8 and 16 rows. Compare nonlinear columns with independently evaluated Bernstein sums.
- Approximation: Compare both orders of tensor evaluation on the same grid and account for rounding in the final point.

The work comparison for `gridValue` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each column overwrites the scratch prefix and copies out the answer before the next column. Change one result and repeat the probe to check that no column aliases another. Current evidence does not establish the full reuse and invalidation comparison for `gridValue`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two endpoint paths and two physical rate paths determine a four-row longitudinal cubic at their common inner degree.

Source and cases include [AutoMovieGeometryBernsteinGrid64.hermite](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts), [prepareBernsteinHermiteGrid](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) and [AutoMovieGeometryBernsteinGrid64.test.ts, line 35](../../../src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#L35).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts#builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For C aligned controls emit 4C triples. Reuse the two elevated end rows while forming the two handles. Elevating endpoints again for the handles would copy 2C controls on equal-degree input. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Four rows encode position and derivative constraints at the opposite ends of the interval.
- Spatial queries: Column identities come from the common chart. No nearest-point matching is valid.
- Coupling: Multiply each rate by one third of the physical interval length for its incident handle.
- Numerical decisions: A length L multiplies outgoing and incoming rates by L/3 and −L/3. Recover both physical derivatives after conversion and compare the unequal-degree endpoint curves.
- Approximation: The Hermite law specifies the patch. Compare endpoint positions and physical slopes without fitting interior samples.

The work comparison for `hermite` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public equal-degree case counts three reads from each tracked three-control path. Change one endpoint, compare the untouched opposite rows and restore against a fresh construction. Current evidence does not establish the full reuse and invalidation comparison for `hermite`.

- satisfied: false
