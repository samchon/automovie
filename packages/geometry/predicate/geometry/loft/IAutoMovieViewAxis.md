# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The station reader gives an origin in millimetres and dimensionless axes. Straight, horizontal, level, minimal, jointed and parallel frames share this interface across different generating laws.

Source and cases include [IAutoMovieViewAxis.IAxis.at](../../../src/geometry/loft/IAutoMovieViewAxis.ts), [engineViewParallelAxis](../../../src/internal/surface-frame/engineViewParallelAxis.ts), [level](../../../src/internal/surface-frame/engineViewAxis/level.ts), [engineViewAxis](../../../src/internal/surface-frame/engineViewAxis.ts) and [IAutoMovieViewAxis.test.ts, line 129](../../../src/geometry/loft/IAutoMovieViewAxis.test.ts#L129).

The earlier record reports 38 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at avoids derivative work, reuses prepared axis tables, and preserves edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A value-only call makes zero public jet calls. The level spline reader uses prepared spans. Compare coordinate reads at 16 and 32 stations with rebuilding all spline data on each probe. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A frame alone defines the section plane. It requires no ring construction.
- Spatial queries: Prepared turning and spline intervals select the station without a nearest-point query. Compare the side chosen at joints.
- Coupling: The axis family determines orientation constraints and the common station origin. The value reader need not differentiate the frame.
- Numerical decisions: Compare origins with direct station placement. Measure unit length and orthogonality at the public 1e-11 tolerance and check orientation through a bend. Value and jet agreement alone cannot establish the generating law.
- Approximation: Check each family against its generating frame and verify unit vectors after normalization. A sampled orthogonality check does not bound the full domain.

The work comparison for `at` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each factory owns the data for its axis. Repeated reads must not touch the source knot arrays again. Change one support or direction and compare the restored frame with a new factory. Current evidence does not establish the full reuse and invalidation comparison for `at`.

- satisfied: false

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An analytic axis may expose its value and two derivatives in the station, root or angle chart. A singular conversion or out-of-domain parameter can return null.

Source and cases include [IAutoMovieViewAxis.IAxis.jet](../../../src/geometry/loft/IAutoMovieViewAxis.ts), [engineViewParallelAxis](../../../src/internal/surface-frame/engineViewParallelAxis.ts), [level](../../../src/internal/surface-frame/engineViewAxis/level.ts), [engineViewAxis](../../../src/internal/surface-frame/engineViewAxis.ts) and [IAutoMovieViewAxis.test.ts, line 61](../../../src/geometry/loft/IAutoMovieViewAxis.test.ts#L61).

The earlier record reports 38 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The level implementation shares the value and derivatives in one read per spline. Compare two span searches with four separate value and derivative lookups and count reparameterization once. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The analytic jet returns the frame and its two derivative orders without sampling nearby sections.
- Spatial queries: One spline span determines the value and rates. Verify the selected side at knot boundaries and failures outside the chart.
- Coupling: AutoMovieGeometryViewAxisJet.parameter applies the first- and second-order chain rules to the same frame data.
- Numerical decisions: Compare an analytic line and a curved axis against independently differentiated basis functions, including both terms in the second-order chain rule. Check domain and overflow refusals.
- Approximation: Check analytic derivatives directly and treat finite differences as a secondary comparison. Preserve null on an unresolved parameter conversion.

The work comparison for `jet` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The frame law and prepared splines are independent of the query chart. Change the parameterization, check both derivative orders and compare the restored request with a fresh analytic axis. Current evidence does not establish the full reuse and invalidation comparison for `jet`.

- satisfied: false
