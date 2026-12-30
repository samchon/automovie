# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewJointedPath.create](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.ts), through [create.ts](../../../src/internal/surface-frame/engineViewJointedPath/create.ts), builds a frame reader from a starting basis and admitted turns. Frames and jets share the same piece selection and displacement law.

[AutoMovieGeometryViewJointedPath.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts) covers straight, midpoint and repeated partial-turn probes. Compare interleaved frame and jet requests to a traversal from the start.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts#scales lookup cleanly over many turns, reuses turn displacement across at/jet, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare n turn starts and ends once. A query uses at most one partial integration instead of replaying all preceding turns. No mesh or mass is required.
- Shape construction: The centreline follows straight runs and quintic turns. No patch tessellation is needed.
- Spatial queries: Ordered starts use prepareFirstAtOrAfter. Overlapping entries fall back to authored-order scanning. Check the exact start and end of each turn.
- Coupling: [One Rodrigues pair](../../../src/internal/vectors/tuple3/rotateWithSineCosine.ts) supplies the tangent and chart rotations from one angle reduction. The moving jet reuses the perpendicular vectors in its second derivative, requiring five derivative crosses instead of nine. The straight jet writes zero rotational rows directly.
- Numerical decisions: Divide the second angular derivative by the full width twice to avoid overflowing its square. A nonfinite angular derivative or frame derivative component refuses the jet before parameter conversion. Compare both limiting frames and derivatives at each turn boundary and the exact shared endpoint chosen by station order.
- Approximation: Bound accumulated displacement and twist against direct integration. A matching frame value alone does not establish derivative accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared records own copied turn axes and endpoint frames. The old lastShare and displacement fields retained probe history. A partial read now integrates its own offset without any retained result. Compare permuted stations, edited turns and undo with fresh paths.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewJointedPath.integrate](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.ts), through [integrate.ts](../../../src/internal/surface-frame/engineViewJointedPath/integrate.ts), returns displacement over a specified length of one quintic turn for both setback calculation and partial frame placement.

[AutoMovieGeometryViewJointedPath.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts) covers straight and curved displacements. Compare complete and partial turns with independent integration, including each panel transition.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts#verifies prepare, create and integrate across scales, axes and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Zero length needs no rotation. Zero angle needs three products. One sine/cosine pair serves an eligible full turn. No mesh or mass is calculated.
- Shape construction: The requested integral has three coordinates. Sampling an entire path is unnecessary.
- Spatial queries: No candidates are pruned. Quadrature locations follow the integration interval.
- Coupling: Split the tangent into axial, transverse and cross components. Only the two rotating components need shared scalar integrals.
- Numerical decisions: Check exact zero length, zero angle and signs on reversed rotations. The full-turn series requires the entire span and angle magnitude at most two pi.
- Approximation: FULL_TURN_COEFFS documents truncation below 4e-16 before length scaling and arithmetic. Other intervals use two, three or eight Gauss panels. Independent bounds for displacement after accumulation remain necessary.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The node arrays depend only on quadrature rules. The two-number sine/cosine workspace is overwritten before reading. Alter the partial length and restore it to compare direct displacements without a result cache.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewJointedPath.prepare](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.ts), through [prepare.ts](../../../src/internal/surface-frame/engineViewJointedPath/prepare.ts), converts successive centres and half-lengths to lengths, directions and admitted turns. Both runs and jointed axes consume this path.

[AutoMovieGeometryViewJointedPath.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts) covers straight, bent and rejected paths. Check the first invalid segment, reversal, incompatible half-length and overrun separately.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts#verifies prepare, create and integrate across scales, axes and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n centres compute n minus one segments and at most n minus two full displacements. No frame table, shape or mass is prepared.
- Shape construction: The result describes the path before any section planes are constructed.
- Spatial queries: Only immediate neighbours constrain the setbacks. A spatial hierarchy would not determine authored adjacency.
- Coupling: A turn uses the two unit directions and the integrated displacement. Two adjacent setbacks constrain the remaining straight length.
- Numerical decisions: Reject vanishing separations and near-opposite segments. A positive turn needs a positive half-length. A straight turn retains zero span.
- Approximation: Compare right-angle and shallow setbacks with analytic symmetry and independent quadrature. Check station accumulation at the final segment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Lengths and directions are shared across neighbouring turns. Probe preparation is independent of earlier calls. Edit an interior half-length and restore it, comparing turns, stations and ordered refusals.

- satisfied: false

