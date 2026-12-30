# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.horizontal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.horizontal](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [horizontal.ts](../../../src/internal/surface-frame/engineViewAxis/horizontal.ts), selects a level section at the station height with chart axes along positive X and Z. Both constant and changing section profiles can use it.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) checks cardinal axes and height. Compare signed stations with explicit horizontal planes.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Delegate once to straight with constant directions. No spline, shape or mass is created.
- Shape construction: Every plane is a translation of the same basis. No joins or trim faces are evaluated.
- Spatial queries: Height directly selects the plane without index visits.
- Coupling: The cross of Z and X is positive Y. Drift and rotation derivatives therefore require no solve.
- Numerical decisions: The basis order fixes handedness. Check the exact normal at negative and positive heights.
- Approximation: Linear height is the generating law. Compare all three origin coordinates with the requested height.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared straight reader retains the constant basis. Change a returned frame and compare the next reading with a fresh axis. No probe builds another reader.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.jointed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.jointed](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [jointed.ts](../../../src/internal/surface-frame/engineViewAxis/jointed.ts), constructs section frames along a path through centres with rounded corners. Path refusal precedes the independent choice of an up direction.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) covers the first projected direction and invalid paths. Include parallel up, zero up, straight runs and a curved joint.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals` and `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One path preparation precedes one seed projection. A failed prerequisite prevents frame construction. No mesh or mass enters.
- Shape construction: ViewJointedPath.create supplies an analytic frame reader. A sweep mesh is unnecessary.
- Spatial queries: The prepared path selects turns by station. It never chooses the spatially closest segment at a crossing.
- Coupling: Reuse the first direction and the up length in AxisDirection.project, then normalize the projected vector with its returned norm.
- Numerical decisions: Check the strict 1e-9 relative projection threshold and the path diagnostic order. This is a conditioning criterion, separate from exact parallelism.
- Approximation: Compare origin and twist along a turn with independent tangent integration, including the initial projection and end station.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned reader copies the starting data and turn records. Count one preparation and no centre rereads across probes. Change a centre or up vector and compare restored results with a fresh reader.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.level

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.level](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [level.ts](../../../src/internal/surface-frame/engineViewAxis/level.ts), prepares the lateral X and Z offsets independently as natural splines of height while preserving level chart axes.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) covers linear drift and stationary offsets. Compare unequal knot layouts and exterior readings.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals` and `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare exactly two offset curves. A jet reads each value and both derivatives together. No mesh or mass is computed.
- Shape construction: The moving origin is sufficient. Following the path tangent would tilt a level section.
- Spatial queries: Each spline locates its own span because the authored heights may differ. Spatial proximity is irrelevant.
- Coupling: Height has derivative one and acceleration zero. ViewAxisJet.fixed and parameter carry the remaining rates into the selected coordinate.
- Numerical decisions: Check endpoint continuation along the end tangent, exact chart directions and derivative ordering at knots.
- Approximation: Use a linear offset and a curved reference with independent natural boundary conditions to compare interior positions and rates.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Hold both fitted splines with the reader and require zero re-fits for all stations. Edit one offset, restore it and compare origin and derivatives with fresh preparation.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.minimal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.minimal](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [minimal.ts](../../../src/internal/surface-frame/engineViewAxis/minimal.ts), transports the initial chart direction along a three-coordinate natural spline using double reflection. Station probes request a value or its analytic frame jet.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) covers exterior, interior and on-step readings and reversed probe order. Compare regular and subnormal speeds.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals` and `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare three splines and the transport nodes. A jet measures speed once and shares the normalized tangent with the frame instead of computing a second length. No mesh or mass is requested.
- Shape construction: The sampled transport supplies orientation while the origin is read from the generating curve. The last partial step fixes the exterior frame.
- Spatial queries: The ordered table advances through at most n minus two interior knots for m steps, replacing m independent searches. One located span at a probe supplies all three coordinates and any partial reflection. [The internal cases](../../../src/internal/surface-frame/engineViewAxis/minimal.test.ts) compare frame and jet values at endpoints and in spans.
- Coupling: Each node depends on its predecessor. A partial interval needs at most one double reflection. The jet differentiates the rotation-minimizing law at that frame.
- Numerical decisions: Reject a nonpositive or nonfinite step and a count outside array capacity. Each stored point, tangent and transported basis uses the same indexed station, avoiding disagreement between a rounded step sum and an indexed product. An unrepresentable reciprocal speed requires component division. A zero or overflowing speed leaves no jet.
- Approximation: Compare a refined transport and analytic straight continuation, including twist, interior derivative errors and the offset point displacement. Reproducibility alone gives no error bound.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One node table belongs to the copied knots, first direction and step. Count no knot reads or table builds on later probes. Compare step edits and restored station order with fresh preparation.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.normal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.normal](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [normal.ts](../../../src/internal/surface-frame/engineViewAxis/normal.ts), returns the advancement direction from the two ordered section axes. Both oblique and level frames use the same convention.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) checks the horizontal and rotated bases. Compare reversal of the input order.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#a prepared straight frame keeps its basis, origin and normal together`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One cross product reads two triples. Origin, derivatives, mesh and mass are unused.
- Shape construction: The plane already exists. No surface is rebuilt.
- Spatial queries: The two vectors are explicit and require no search.
- Coupling: Use v crossed with u without a normalization solve. Unit length follows only for an orthonormal pair.
- Numerical decisions: Check the orientation against cardinal axes. This arithmetic result is not an exact face admission predicate.
- Approximation: Compare each component with independent minors, including a nonunit basis. No transport approximation occurs.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result is calculated directly from the current axes. Changing origin alone cannot affect it. Restore a swapped basis and compare against a new frame.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.runs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.runs](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [runs.ts](../../../src/internal/surface-frame/engineViewAxis/runs.ts), maps distances along original segments to stations on their remaining straight portions after the two neighbouring setbacks.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) covers run endpoints and bad paths. Compare the original segment coordinates with the integrated station intervals.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One path preparation and one record per segment replace building and probing a full frame reader. No chart seed, mesh or mass is needed.
- Shape construction: Straight intervals describe available placement spans before any sections are lofted.
- Spatial queries: Authored index supplies the adjacent turns directly. No nearest segment is selected.
- Coupling: A run starts at the prior turn end and stops before the next setback. ViewJointedPath.prepare checks their common length budget.
- Numerical decisions: Preserve path refusal order and inspect equality when the two setbacks consume the segment. No exact face sign is involved.
- Approximation: Check that station change equals retained length and that the next run starts after exactly one turn span. Include the integrated setback error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse lengths and turns within this mapping. The returned intervals hold no search state. Compare a resized corner and its undo with fresh path and interval calculations.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.straight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxis.straight](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts), through [straight.ts](../../../src/internal/surface-frame/engineViewAxis/straight.ts), moves a section origin along the constant normal of the supplied basis. The horizontal special case and oblique planes share this reader.

[AutoMovieGeometryViewAxis.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) covers input copying and signed displacement. Compare an oblique section with an independent rigid basis.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#a prepared straight frame keeps its basis, origin and normal together` and `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One cross product at preparation serves q station probes instead of q crosses. No spline, mesh or mass is built.
- Shape construction: The generating profile remains outside the frame reader. Translation requires no tessellation.
- Spatial queries: A supplied station uniquely identifies the plane. No hierarchy is needed.
- Coupling: Use the same normal in the translation and first derivative, zero acceleration and fixed chart axes.
- Numerical decisions: Check the ordered cross of v and u. No unit correction is applied to already admitted directions.
- Approximation: Compare the translated origin and both derivatives to the linear law. Parameter jets use the selected inverse map only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Copy all three input tuples once and return fresh axes. Change an input and a previous result separately, then compare repeated reads and a restored declaration with a new reader.

- satisfied: false

