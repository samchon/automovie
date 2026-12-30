# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Adding two triples translates a point or combines vectors in the caller’s units.

Source and cases include [AutoMovieGeometryCurveMath64.add](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [add](../../../src/internal/curve/engineCurveMath64/add.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read six components and form one output tuple with three additions. A mapped intermediate plus a copy would require a second tuple. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The result is a new triple. No surface or curve is generated.
- Spatial queries: Operand positions are fixed. No candidate search applies.
- Coupling: Each component sum uses just the corresponding two entries.
- Numerical decisions: Compare signed coordinate sums with independently rounded dyadic sums, including cancellation and an unchanged axis.
- Approximation: Compare with one rounded addition per component. No interpolation is involved.

The work comparison for `add` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result owns three numbers. Change a source coordinate and verify that a previous sum survives both the edit and its undo. Current evidence does not establish the full reuse and invalidation comparison for `add`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.angular

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Closed-loop interpolation wraps the neighbouring stations and converts their per-phase slopes to one-third handles. The last and first widths can differ.

Source and cases include [AutoMovieGeometryCurveMath64.angular](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [angular](../../../src/internal/curve/engineCurveMath64/angular.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One padded field with n+3 rows supplies n handles. Compare its width preparations with three separate scalar passes and count padded entries that do not become outputs. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Handles parameterize the cyclic cubic without sampling a polygon.
- Spatial queries: Wrapped neighbours are chosen by index instead of proximity.
- Coupling: Padding supplies the neighbours across the seam. The field slope calculation separates coordinates.
- Numerical decisions: Check the first and last slopes by applying the nonuniform harmonic formula to their wrapped neighbours. A change of direction should flatten the affected component.
- Approximation: Check against the prescribed periodic PCHIP rule. It imposes a slope law rather than a bound on unknown intermediate data.

The work comparison for `angular` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Padded samples reference the original loop only during field evaluation. Change the final width and inspect both seam handles before and after undo. Current evidence does not establish the full reuse and invalidation comparison for `angular`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.clone

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A detached tuple holds the caller’s three coordinates. Subdivision and endpoint conversion use it where output mutation must be isolated.

Source and cases include [AutoMovieGeometryCurveMath64.clone](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [clone](../../../src/internal/curve/engineCurveMath64/clone.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read three entries and allocate one tuple. A shape build or a deep copy of the entire control polygon is unnecessary for a single endpoint. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: No shape is constructed. Only the requested triple is copied.
- Spatial queries: Read indices zero through two directly.
- Coupling: Copying a component is independent of the other two.
- Numerical decisions: Compare binary64 bits including negative zero. No multiplication, tolerance or orientation predicate is involved.
- Approximation: Preserve the represented values without any arithmetic conversion.

The work comparison for `clone` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Mutate the copy and the original separately. A second copy after restoring the source must agree in all coordinates and have a distinct identity. Current evidence does not establish the full reuse and invalidation comparison for `clone`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.cubic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A cubic Bernstein span returns a single point. At either endpoint the corresponding control is sufficient even if the opposite end has extreme coordinates.

Source and cases include [AutoMovieGeometryCurveMath64.cubic](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [cubic](../../../src/internal/curve/engineCurveMath64/cubic.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An endpoint reads one control instead of all four. In the interior build four basis weights once, against twelve for independent coordinate formulas. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A single point is sufficient. Endpoint copies require no other control geometry.
- Spatial queries: The caller supplies t directly, with no interval search.
- Coupling: Interior coordinates share four basis weights. Endpoints require no weights.
- Numerical decisions: Compare with de Casteljau at the two endpoints, the midpoint and the adjacent representable parameters. Include alternating large signs and track any overflow.
- Approximation: Compare the Bernstein basis sum with the same cubic reduced by repeated affine blends.

The work comparison for `cubic` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Weights are local to t. Change one inactive endpoint and check the opposite endpoint without reading the changed value. Compare an interior query after undo. Current evidence does not establish the full reuse and invalidation comparison for `cubic`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The per-chart rate is the quadratic Bernstein derivative divided by the supplied width. Endpoint rates depend on just the two incident controls.

Source and cases include [AutoMovieGeometryCurveMath64.derivative](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [derivative](../../../src/internal/curve/engineCurveMath64/derivative.ts), [endpointDerivative](../../../src/internal/curve/engineCurveMath64/endpointDerivative.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For an endpoint read two triples against four needed in the interior. Share the three basis weights across coordinates and count exceptional quotients separately. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: One tangent is returned without building a derivative curve.
- Spatial queries: The local parameter selects the endpoint or the interior formula.
- Coupling: One reciprocal width scales the weighted differences. The endpoint pair bypasses the interior quadratic.
- Numerical decisions: Compare the scaled differences against rational derivatives for negative and subnormal nonzero widths. The ordinary reader may round outside the finite range. Strict Hermite conversion refuses unresolved rates.
- Approximation: The analytic rate replaces any finite-difference estimate. Check overflow of both the reciprocal and the intermediate differences.

The work comparison for `derivative` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The endpoint helper shares no results across charts. Modify the width while retaining the controls, then restore it and check both endpoints and an interior derivative. Current evidence does not establish the full reuse and invalidation comparison for `derivative`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The field wrapper delegates to AutoMovieGeometryPchip64.fieldSlopes for componentwise derivatives on common station coordinates. An extremum in one channel need not flatten the others.

Source and cases include [AutoMovieGeometryCurveMath64.fieldSlopes](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [fieldSlopes](../../../src/internal/curve/engineCurveMath64/fieldSlopes.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare n−1 widths once for C triples per row rather than 3C times. Count 3Cn scalar sample reads and compare with separate component evaluation. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The output table contains tangent triples without emitting a mesh.
- Spatial queries: Ordered station indices establish correspondence across rows.
- Coupling: The public PCHIP owner shares station widths across components. Sign changes are evaluated separately per series.
- Numerical decisions: Use a linear coordinate, an extremum and a constant coordinate on nonuniform stations. Compare each with an independently evaluated scalar slope law.
- Approximation: Check against shape-preserving slopes on the same stations. A derivative estimate of an unknown source needs a separate error argument.

The work comparison for `fieldSlopes` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Widths are shared only within one field. An edited station changes several neighbouring derivatives. Compare each column with a fresh field after undo. Current evidence does not establish the full reuse and invalidation comparison for `fieldSlopes`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two chart endpoints and their derivatives give four cubic controls. The chart width multiplies each rate before its handle is added or subtracted.

Source and cases include [AutoMovieGeometryCurveMath64.hermite](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [hermite](../../../src/internal/curve/engineCurveMath64/hermite.ts), [cubicFromHandles](../../../src/internal/curve/engineCurveMath64/cubicFromHandles.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 69](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L69).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The shared cubicFromHandles helper constructs four output triples. Ordinary widths avoid the two additional scaled tuples in separate multiply and add calls. A subnormal factor uses two temporary offsets to multiply before dividing by three. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Two endpoint clones and two incident handles define the full curve.
- Spatial queries: The four endpoint constraints are supplied in order.
- Coupling: The width sets a common scale for the two independent endpoint rates.
- Numerical decisions: Compare endpoint slopes obtained by differencing the returned handles with the specified rates. Tiny width or a large offset can round a handle onto an endpoint.
- Approximation: Compare with the Hermite basis under the physical chart. A rounded-away handle can alter the recovered rate.

The work comparison for `hermite` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each curve owns its endpoint copies. Change the incoming rate at one end and check the other handle against the original, then compare all controls after undo. Current evidence does not establish the full reuse and invalidation comparison for `hermite`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.mix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An affine blend returns a detached point at the requested parameter. The endpoints bypass arithmetic on the unused triple.

Source and cases include [AutoMovieGeometryCurveMath64.mix](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [mix](../../../src/internal/curve/engineCurveMath64/mix.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 12](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L12).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#mix preserves endpoints and a finite midpoint across an overflowing difference`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For zero or one copy one triple without component blends. Otherwise call mixCoordinate three times. A general cubic evaluation would add unused weights and controls. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The result contains one point, including for extrapolated parameters.
- Spatial queries: The two operands are supplied directly. No spatial witness is sought.
- Coupling: Each component uses the same unclamped parameter. Endpoint cases copy the selected input.
- Numerical decisions: Compare opposite large coordinates with a high-precision affine sum. Check both exact endpoint copies and an interior cancellation where a direct difference overflows.
- Approximation: The affine law is authoritative. Check its finite fallback when the coordinate difference overflows.

The work comparison for `mix` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The weight belongs to one pair. Change the inactive endpoint, mutate the returned copy and restore the input, comparing the midpoint with a fresh evaluation. Current evidence does not establish the full reuse and invalidation comparison for `mix`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Positive relative widths divide a cubic into consecutive local charts. For fewer than two widths the returned span is a copy. When the forward ratio rounds to one, the reverse chart can still resolve a short final interval.

Source and cases include [AutoMovieGeometryCurveMath64.partition](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [partition](../../../src/internal/curve/engineCurveMath64/partition.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 139](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L139).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Compute n−1 suffix ratios and n−1 successive splits. Avoid the old initial clone for multiple widths and the repeated restrictions of independently generated intervals. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Each local cubic inherits the parent law and ordered seam coordinates.
- Spatial queries: The supplied widths determine successive cuts without searching by length.
- Coupling: A split changes the domain of the remaining tail. Suffix ratios must use the same remaining interval.
- Numerical decisions: Scale overflowing sums together. Compare two maximum widths and a dominant first width against rational suffix fractions. For [2^60,1,1] the first cut uses the reverse chart and the remaining pair divides equally. A share that rounds to zero even from its nearer end refuses explicitly.
- Approximation: Compare with mapped parent evaluation including the accumulation of rounding across many cuts.

The work comparison for `partition` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every split supplies the next remainder. Check that child mutation cannot move a neighbour and that editing and restoring the widths restores all endpoints and failure conditions. Current evidence does not establish the full reuse and invalidation comparison for `partition`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar multiplies the three coordinates of a point or derivative. A negative scale reverses a displacement.

Source and cases include [AutoMovieGeometryCurveMath64.scale](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [scale](../../../src/internal/curve/engineCurveMath64/scale.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Perform exactly three products for one tuple without a matrix allocation. Compare with a full diagonal transform for the same vector. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The scale changes component values without adding vertices.
- Spatial queries: No distance ranking or index is required.
- Coupling: The three products use one common multiplier.
- Numerical decisions: Use powers of two and negative factors to check component signs and underflow against rounded products.
- Approximation: Account for a single rounded multiplication per coordinate, including subnormal products.

The work comparison for `scale` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the supplied scale and input triple enter this result. Edit the factor and restore it, checking that previous outputs and the source remain independent. Current evidence does not establish the full reuse and invalidation comparison for `scale`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Scalar station data use the public PCHIP slope law. A monotone interval and a local maximum exercise distinct slope decisions.

Source and cases include [AutoMovieGeometryCurveMath64.slopes](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [slopes](../../../src/internal/curve/engineCurveMath64/slopes.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build n−1 widths and secants for n samples instead of recomputing the two adjacent secants at each interior knot. Count the endpoint cases separately. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The scalar derivative list is the output. A cubic mesh is unnecessary.
- Spatial queries: Consecutive abscissae establish the slope stencil.
- Coupling: Interior slopes depend on the two neighbouring secants. Endpoint limiting needs its own one-sided rule.
- Numerical decisions: Compare nonuniform linear data and a sign change with weighted harmonic means and the one-sided limiter. No geometric tolerance determines the sign.
- Approximation: A flat extremum follows the PCHIP convention. Check monotonicity of the resulting cubic on each interval.

The work comparison for `slopes` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The widths and secants live through one derivative pass. Change one sample and restore it. Compare the affected neighbouring slopes and both endpoint values. Current evidence does not establish the full reuse and invalidation comparison for `slopes`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.spans

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One angular handle at each node supplies the two incident cubic spans. Each outgoing width scales both handles of its own span, including the closing span.

Source and cases include [AutoMovieGeometryCurveMath64.spans](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [spans](../../../src/internal/curve/engineCurveMath64/spans.ts), [cubicFromHandles](../../../src/internal/curve/engineCurveMath64/cubicFromHandles.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 182](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L182).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n spans cubicFromHandles writes 4n output triples, avoiding 2n temporary scaled handles. The incoming and outgoing sides need no new slope pass. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The final span wraps to the first point. Each output owns both endpoints.
- Spatial queries: Ring indices determine adjacency irrespective of geometric separation.
- Coupling: One node handle is used by both adjacent spans with their respective widths.
- Numerical decisions: Divide the two endpoint differences at a join by their own widths before comparing rates. Include the closing seam on unequal widths and a zero handle.
- Approximation: Check positions and chart-scaled derivatives on both sides of each seam. Rounding can affect the reconstructed rates.

The work comparison for `spans` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Clone each endpoint for its returned span. Edit a handle, inspect both incident cubics and compare all restored controls and joins with a fresh loop. Current evidence does not establish the full reuse and invalidation comparison for `spans`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A cubic split returns two local spans whose incident endpoints coincide. Affine and weighted interpolation follow different rounding paths.

Source and cases include [AutoMovieGeometryCurveMath64.split](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [split](../../../src/internal/curve/engineCurveMath64/split.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 119](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L119).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Six vector blends produce both halves. Two independent de Casteljau triangles would require twelve. The shared point is copied once to separate ownership. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: One triangular reduction supplies both child curves and a copied seam.
- Spatial queries: The caller provides the split parameter. There is no nearest-point search.
- Coupling: Each intermediate blend uses two values from the preceding level. Both child endpoints derive from one final blend.
- Numerical decisions: Compare with the parent at mapped phases t·u and t+(1−t)u for each branch. Check a split at zero, one and an interior parameter with unequal coordinates.
- Approximation: Compare weighted and affine modes with the parent under each child’s change of variable.

The work comparison for `split` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse each intermediate within the triangle and copy the seam. Change the first returned seam point and ensure the second remains fixed, then recompute after undo. Current evidence does not establish the full reuse and invalidation comparison for `split`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Subtracting triples gives a directed displacement. Reversing the inputs reverses the sign of each nonzero component.

Source and cases include [AutoMovieGeometryCurveMath64.sub](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [sub](../../../src/internal/curve/engineCurveMath64/sub.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 21](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L21).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#performs detached vector arithmetic and unclamped affine mixing across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three subtractions produce one tuple. Negating the second input before adding would allocate an extra tuple and perform three extra operations. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A displacement vector carries no connectivity.
- Spatial queries: The ordered pair is supplied by the caller.
- Coupling: Each coordinate subtracts the second operand from the first.
- Numerical decisions: Compare direct differences for nearby large positions and opposite signs with independently rounded subtraction. The operation does not certify finite differences for every finite input.
- Approximation: Check the rounded difference directly, especially for nearly coincident inputs.

The work comparison for `sub` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The displacement is independent of later changes to the input arrays. Translate both inputs together and restore them, checking cancellation and the original difference. Current evidence does not establish the full reuse and invalidation comparison for `sub`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.toHermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A positive width and four complete triples define a Hermite chart. The converter returns copied endpoints and their per-chart rates or refuses an unresolved rate.

Source and cases include [AutoMovieGeometryCurveMath64.toHermite](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.ts), [engineCurveMath64](../../../src/internal/curve/engineCurveMath64.ts), [toHermite](../../../src/internal/curve/engineCurveMath64/toHermite.ts), [endpointDerivative](../../../src/internal/curve/engineCurveMath64/endpointDerivative.ts) and [AutoMovieGeometryCurveMath64.test.ts, line 80](../../../src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#L80).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts#converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: After shape validation, read two incident controls at each endpoint instead of all four twice. A constant component needs no exact quotient. Count exceptional dyadic divisions only when the scaled difference is zero or overflows. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return the two endpoint positions and their physical derivatives without a sampled approximation.
- Spatial queries: Endpoint indices select the four controls. There is no geometric search.
- Coupling: The two endpoint differences share the chart width. The conversion admits the whole input before computing either pair.
- Numerical decisions: Compare 3 times each endpoint difference divided by the width with an exact quotient. Check a subnormal width with equal coordinates, a tiny nonzero rise and an unrepresentable rate.
- Approximation: The inverse basis law is analytic. If a nonzero rate cannot be represented, preserve the strict conversion failure.

The work comparison for `toHermite` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both endpoint calls use the same admitted width. A malformed control or width edit must be visible before returning a record. Compare the complete restored chart with fresh conversion. Current evidence does not establish the full reuse and invalidation comparison for `toHermite`.

- satisfied: false
