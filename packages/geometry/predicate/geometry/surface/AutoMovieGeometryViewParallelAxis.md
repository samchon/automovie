# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParallelAxis.create](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts), through [create.ts](../../../src/internal/surface-frame/engineViewParallelAxis/create.ts), admits two fixed chart directions and three independent origin outlines. Parallel frames can drift without following the origin tangent.

[AutoMovieGeometryViewParallelAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts) covers direction rejection, drifting origins and pole coordinates. Check refusal order and the first failing coordinate.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Outside a source map the frame value reader raises the coordinate error. The jet reader returns null before differentiating the out-of-domain curve. Compare both branches at the endpoint and immediately beyond the admission tolerance.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#create validates orthonormal directions including NaN and evaluates exact frames and jets` and `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#jet returns null on chain-rule overflow and transfers cleanly into root parameter` and `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#create reads source knots once, reuses prepared curves across probes, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Both lengths must pass before evaluating the dot product. Forward each warning with its coordinate, including when axes share a declaration. Compare the ordered list with separate preparations through the first failure.

- Requested properties: Prepare one curve per distinct input object. A regular jet evaluates one polynomial per such curve and one transfer per distinct parameter map. No mesh or mass enters.
- Shape construction: Each origin has three supplied scalar laws. Axes stay fixed, so no transport table is needed.
- Spatial queries: Each natural spline checks the preceding span hint against its own knots before searching. Identical maps can still have different knot partitions.
- Coupling: Value probes use [valueAt](../../../src/internal/curve/engineViewOutlineRead/valueAt.ts) with a shared station conversion. Jet probes compose [readOutlinePolynomial](../../../src/internal/curve/engineViewOutlineRead/readOutlinePolynomial.ts) and transferJet through [applyOutlineStation](../../../src/internal/curve/engineViewOutlineRead/applyOutlineStation.ts) before ViewAxisJet.fixed packages the frame.
- Numerical decisions: Compare lengths and orthogonality with 64 times machine epsilon. Unavailable transfers and overflowing chain products have no jet. Check finite common-pole limits separately.
- Approximation: Compare the value and both rates with three independently differentiated source curves. An endpoint value need not vanish without closure.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared axis owns copied directions, curve references and the owner of each reusable map. No later station should rebuild them. Compare changed and restored declarations with separate preparations, including mutation of returned axes.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.from

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParallelAxis.from](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts), through [from.ts](../../../src/internal/surface-frame/engineViewParallelAxis/from.ts), preserves an authoritative metre declaration for serialization and prepares millimetre origin curves with unchanged chart directions.

[AutoMovieGeometryViewParallelAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts) is the metre-to-millimetre control. Include nonzero offsets, selected parameters and an invalid chart.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#from converts metres to millimetres once and source returns isolated copies`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One detached declaration and three scaled outlines feed a single create. No assembly or mass aggregation is requested.
- Shape construction: Scaling precedes spline fitting. It builds no section faces.
- Spatial queries: No correspondence search is needed because each coordinate is named.
- Coupling: Use ViewOutline.scale for knots, ranges and selected poles. Carry successful warnings through attachment and forward failures before attaching a declaration.
- Numerical decisions: Compare converted endpoints and the first refused coordinate against direct creation. Basis vectors remain dimensionless.
- Approximation: Compare metre values with millimetre readings divided by 1000 across a span, including derivatives in the selected coordinate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The original copy serves source queries while the prepared curves serve probes. Alter the original nested arrays and undo, checking that the existing handle does not change or rebuild.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.source

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParallelAxis.source](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts), through [source.ts](../../../src/internal/surface-frame/engineViewParallelAxis/source.ts), returns a detached declaration only for a prepared axis carrying parallel metadata. Other axis kinds give null.

[AutoMovieGeometryViewParallelAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts) covers the missing declaration and copy isolation. Compare all nested jets, ranges and basis coordinates.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#from converts metres to millimetres once and source returns isolated copies`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An absent declaration costs one lookup. Otherwise copy n knots across three axes with zero spline solves, frame reads, meshes or mass sums.
- Shape construction: No sampled frame can stand in for authored knots. Copy the original curves.
- Spatial queries: No inverse search through the evaluated trajectory occurs.
- Coupling: copy uses unit scales for every coordinate and copies both direction records. No coupled solve remains.
- Numerical decisions: Presence of parallel metadata chooses the branch. No numerical sign or axis reconstruction is needed.
- Approximation: Exact declaration round-trip is the control. Fitting sampled origins would change source identity.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each request returns fresh writable records. Mutate a returned knot and direction, then read again against the original declaration. No recompilation is justified.

- satisfied: false
