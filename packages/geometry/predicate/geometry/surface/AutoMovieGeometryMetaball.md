# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.density](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [evaluateMetaball.ts](../../../src/internal/metaball/evaluateMetaball.ts), evaluates only the dimensionless compact cubic field at a point. The density callback returned by prepareMetaball supplies the same support tree as the gradient reader.

[AutoMovieGeometryMetaball.test.ts](../../../src/geometry/surface/AutoMovieGeometryMetaball.test.ts) covers overlapping kernels across a split and comparison to sample. Include outside and boundary probes. The previous 22-case selection predates the outward box change.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#keeps density-only reads identical across hierarchy changes and edits` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#never re-reads source coefficients during point or extraction queries`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Passing no gradient skips differentiation and normalization. Compare zero derivative contributions with one per active kernel in sample. There are no mesh builds or mass sums.
- Shape construction: The scalar field precedes polygonization. No lattice samples or triangles are needed.
- Spatial queries: An outside probe visits the root once with zero support tests versus n for a full walk. Use inclusive outward support bounds, and compare all n contributions when boxes overlap completely.
- Coupling: Each support contributes strength times the cube of one minus normalized squared distance inside its radius. Keep the left-first traversal order through every branch.
- Numerical decisions: Check the zero contribution on the support boundary and stable additions under declaration permutation. The hierarchy order is deterministic but summation is rounded.
- Approximation: Compare to an independently evaluated analytic field in matching order. No grid interpolation or fitted density is used.

A kernel of strength 1e100 can have a large density inside a unit radius by a few ulps even if the computed squared distance rounds to one. [metaballBoundaryGap](../../../src/internal/metaball/metaballBoundaryGap.ts) computes the positive gap on the common integer grid within sixteen machine epsilons of the boundary and rounds the ratio once. The scalar probe rounds each addition normally. [Cell bounds](../../../src/internal/metaball/addMetaballBounds.ts) instead enclose the analytic law and serve extraction only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Use the prepared root for the first and every subsequent point. Count zero builds and source rereads over 16 and 32 probes and compare changed and restored coefficients with a freshly prepared field.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.extract

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.extract](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [extractMetaball.ts](../../../src/internal/metaball/extractMetaball.ts), polygonizes the density-one surface at the specified spacing. A budget failure, stationary threshold, invalid mesh, empty field or unresolved cell carries its own finding. A retained mesh may conceal a hollow.

[AutoMovieGeometryMetaball.test.ts](../../../src/geometry/surface/AutoMovieGeometryMetaball.test.ts) covers a hollow with eight inside corners and a below-threshold centre. The earlier seven-file selection passed 35 cases. The changed support bounds require new evidence.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#bounds density over whole faces and checks each tolerance on reuse` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#shares exact lattice vertices across tiles and points normals outward` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#reports a hidden gap on each face diagonal and the cube diagonal` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#a hidden hollow invalidates the volume even on a retained tile and after undo` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#exposes explicit frontier without hidden symbols and reuses unchanged tiles across local edit and undo`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Charge cell, evaluation, vertex, triangle and byte budgets. A stricter density limit alone can reuse a compatible tile bound without resampling. No volume or mass aggregation is requested.
- Shape construction: Share lattice vertices across tile boundaries and inspect the assembled mesh. Compare orientation, manifold edges, normals and vertex identity with fresh extraction on a sphere and disconnected components.
- Spatial queries: Support boxes reject disjoint cells. [addMetaballBounds](../../../src/internal/metaball/addMetaballBounds.ts) rounds near and far displacements, ratios, powers and sums outward, retaining exact zero and unit factors. Check ambiguous cells, face diagonals and the cube diagonal against an exhaustive field walk, counting tree visits and support tests.
- Coupling: Tiles share global budgets and vertex order. [certifyMetaballCell](../../../src/internal/metaball/certifyMetaballCell.ts) encloses the split when a midpoint rounds and limits work to 256 evaluations. Same-sign corners can still hide an internal sheet. Unresolved coverage retains its finding even if the visible mesh is unchanged.
- Numerical decisions: Check singular stationary samples, reversed winding, empty results and budget precedence. [outsideMetaballLevel](../../../src/internal/metaball/outsideMetaballLevel.ts) distinguishes an exact level corner from a weak peak. Compare equality and neighbouring values with the analytic law. Sampling does not certify topology.
- Approximation: Each emitted triangle lies inside its cell. Bound the face density residual by the larger outward difference between one and the interval endpoints. The recorded coarse sphere bound was seven and equality passed. This dimensionless bound cannot certify displacement in metres.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

collectDirtyTileIndices considers both previous and current support boxes, including shared faces. The historical four- and eight-support examples visited one tile on edit and undo and none on repeat versus eight with a halo. Recheck geometry and ordered findings against full extraction, including reassembly cost.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.sample](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [sampleMetaball.ts](../../../src/internal/metaball/sampleMetaball.ts), computes density, analytic gradient and the outward unit normal together. A stationary point has no normal. A stationary point at density one additionally marks a singular threshold.

[AutoMovieGeometryMetaball.test.ts](../../../src/geometry/surface/AutoMovieGeometryMetaball.test.ts) covers a blend crossing a hierarchy split and stationary samples. Compare gradient components with independent differences and check subnormal components against a scaled direction.

The correction uses the three coordinates already read for density. An apparent unit squared radius can hide a positive interior gap. Both readers recover the gap before differentiation. An interior gap that rounds to zero still requests exact direction recovery. Opposing terms can leave a small nonzero rounding residual even at a stationary point.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#differentiates a blend across a hierarchy split in stable ID order` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#reports stationary centres, a symmetric saddle and an empty level set`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [evaluateMetaball](../../../src/internal/metaball/evaluateMetaball.ts) normally produces density and gradient in one traversal. For an active off-centre term, one further support walk recovers a subnormal sum or one within the cancellation guard. The latter uses the sum of term magnitudes in the maximum norm, multiplied by machine epsilon and a factor of sixteen plus the accumulation length. This is a recovery trigger, not a proven error bound for every field. Include unequal opposing supports in a direct exact control. Central differences alone would take six scalar probes. No extraction or mass work is involved.
- Shape construction: The result is a point sample without faces. Separate buffers preserve the raw gradient even when a nonzero direction rounds to a zero tuple in field units.
- Spatial queries: Use the same outward support boxes and left-first order as density. Compare one outside node visit and zero primitive tests with all supports, then include an all-overlap case.
- Coupling: Reuse each normalized displacement and squared radius ratio for both value and derivative. Negate the direction of the resulting gradient once after the complete sum.
- Numerical decisions: [recoverMetaballGradient](../../../src/internal/metaball/recoverMetaballGradient.ts) sums the three derivatives over a common integer denominator. Scaling the numerators by their maximum magnitude before rounding preserves orientation through underflow. Exact cancellation yields no normal. A missing normal at density one marks the threshold.
- Approximation: Compare the negative gradient direction and length with a direct kernel derivative across scales. A finite-difference sample is a control only, not a bound on all points.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The recovery walk borrows the existing tree and constructs local integer sums. Its cost depends on overlap and denominator growth. Compare first and repeated probes and a radius edit and undo with a fresh reader, including independence of returned gradient and normal tuples.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.prepare](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [prepareMetaball.ts](../../../src/internal/metaball/prepareMetaball.ts), snapshots keyed centres, radii and strengths for deterministic repeated field queries. A successor may inherit an explicitly supplied extraction frontier.

[AutoMovieGeometryMetaball.test.ts](../../../src/geometry/surface/AutoMovieGeometryMetaball.test.ts) covers blank and duplicate keys, invalid coefficients, a changing centre getter and extreme support limits. The earlier focused run passed 22 cases.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#refuses duplicate keys and invalid coefficients` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#rejects overflow in the support, gradient and combined density bounds` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#metaball preparation captures one center per support and shares each hierarchy across probes` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#a changing center getter cannot separate the kernel from its support box`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read each identifier once and three centre coordinates per support. Build one hierarchy for n supports and defer all tiles, meshes and mass work until demanded.
- Shape construction: The prepared object represents compact kernels. It creates no polygonization until extract is called.
- Spatial queries: upperSum computes the outward high endpoint and its negated counterpart gives the low endpoint. Exact sums stay fixed, including lattice boundaries. Compare cutoffs and tied centres with a full support list.
- Coupling: Sort records by identifier before uniqueness and outward peak and slope accumulation. A tiny strength-to-radius quotient takes the factor of six before division. One set of coefficients drives both the index and kernel evaluation.
- Numerical decisions: Reject nonpositive coefficients, blank or repeated keys and overflowing outward support, peak or slope limits. Compare the first failing identifier and failure reason across reordered input.
- Approximation: No polynomial fitting occurs. Check the declared cubic at the centre, boundary and outside each support, including a point next to a rounded endpoint.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned reader owns the support snapshot and exposes its current tile frontier. A changed support invalidates the union of old and new coverage. Require zero hierarchy builds on subsequent probes and compare changed and restored fields and findings with fresh readers.

- satisfied: false
