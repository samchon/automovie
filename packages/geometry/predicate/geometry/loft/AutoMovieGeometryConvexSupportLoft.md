# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.isValidControls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The support loft admits a finite positive tolerance, an optional direction sine strictly between zero and one, positive integral plane, cell and vertex budgets and a nonnegative integral event budget.

Source and cases include [AutoMovieGeometryConvexSupportLoft.isValidControls](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts), [engineConvexSupportLoft](../../../src/internal/loft/engineConvexSupportLoft.ts), [isValidControls](../../../src/internal/loft/engineConvexSupportLoft/isValidControls.ts) and [AutoMovieGeometryConvexSupportLoft.test.ts, line 198](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#L198).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#refuses non-finite/out-of-domain controls and verifies curved support envelope residual, transitions and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Check six control fields before solving any plane intersections. An invalid tolerance should stop before any geometry work. A valid rectangular prism provides a positive construction control. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Only a boolean is requested. No station row or face should be built before control admission.
- Spatial queries: Control ranges require no plane-pair or vertex search.
- Coupling: Each constraint applies independently. A valid work budget does not imply that an actual loft fits it.
- Numerical decisions: Compare the exact interval endpoints, a zero event allowance, fractional limits and nonfinite tolerance with an independent truth table. Admission alone cannot establish feasible plane directions.
- Approximation: The comparison validates the requested tolerance. It makes no assertion about the geometry’s eventual approximation error.

The work comparison for `isValidControls` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No plane data or mesh is captured. Vary one budget at a time, restore it and compare the decision with fresh validation before checking realization. Current evidence does not establish the full reuse and invalidation comparison for `isValidControls`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.realize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Cubic offsets and oriented half-planes determine a lateral mesh in a physical or authored frame. A changing active boundary can add events within a span.

Source and cases include [AutoMovieGeometryConvexSupportLoft.realize](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts), [engineConvexSupportLoft](../../../src/internal/loft/engineConvexSupportLoft.ts), [realize](../../../src/internal/loft/engineConvexSupportLoft/realize.ts), [planSupportLoft64](../../../src/internal/loft/planSupportLoft64.ts), [emitSupportLoft64](../../../src/internal/loft/emitSupportLoft64.ts) and [AutoMovieGeometryConvexSupportLoft.test.ts, line 8](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#L8).

The earlier record reports 71 cases in 15 files passing. The added two-span case passed. Separate enclosure and mesh admission controls failed in that run. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#refines only the curved span at a shared face error bound`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#distinguishes an inactive support from a double contact and two crossings`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#admits the active pair at the sine limit and rejects a weaker pair`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#refuses non-finite/out-of-domain controls and verifies curved support envelope residual, transitions and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Compare the eight lateral triangles of the rectangular prism with uniform extra station rows. Count rejected pairs, exact triple solves and retained rows on the curved fifth-plane case at the same tolerance. The output needs face work and no mass aggregation.
- Shape construction: A failure in a later face could previously leave indices pointing to removed physical sources. The emitter restores the interval’s position, normal, index, physical vertex and omission counts on rejection. Check a valid first interval followed by a stationary corner on a later face. This regression needs a dedicated case. Trace each active half-plane pair into its two lateral faces. Compare the two-span public limits of 4(n+1) cells and 8(n+3) vertices against 8(2n+1) uniform vertices at n=8 and 16.
- Spatial queries: Exclude a pair only when its original determinant signs prove infeasibility. For each retained vertex check all plane inequalities and membership of its active faces.
- Coupling: The pair solves two normal equations. A triple event changes the active interval. Distinct roots must retain distinct stations whenever representable.
- Numerical decisions: The emitter checks each canonical corner against the evaluated offsets, requiring both incident planes to be tight and all others to contain it. It now rejects nonfinite coordinates or normals and checks distinct-index triangles for actual area. Test a collapsed placed edge, a shared event representative outside a third half-space and an overflowing normal. These cases remain unverified. The recorded near-tangent failure spent the zero-event budget. The solver uses original-coordinate integer determinant polynomials and Sturm root counts. Compare zero, one and two events on the two sides of tangency and at equality. Check separate weak-direction thresholds.
- Approximation: For x=1+3y(1−y) the chord midpoint has the largest error, 0.75/n² on n equal intervals. Verify the same final tolerance on adaptive rows and on the frame-transformed output.

The work comparison for `realize` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A row shares its section placement, rate and evaluated offsets across faces. Count one placement and rate per row and compare with the old per-corner and per-face calls. New offsets, frames, directions, budgets or tolerances change the solution. Compare a changed curved span and undo against a fresh loft, including unaffected flat-span incidence. Current evidence does not establish the full reuse and invalidation comparison for `realize`.

- satisfied: false
