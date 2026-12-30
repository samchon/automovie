# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.of

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[of](../../src/model/AutoMovieGeometryAffordanceMarks.ts) converts site and joint frames into headless inspection records through [markAffordances.ts](../../src/internal/affordance-marks/markAffordances.ts). The supplied placement can move the same declarations from model space to a world frame. The viewer decides how to draw them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty list now returns before reading placement or bounds. Each nonempty entry emits an arrow and only a declared outline adds another mark. There are no mesh or mass builds.
- Shape construction: [outlineAffordance.ts](../../src/internal/affordance-marks/outlineAffordance.ts) contributes local corners. The arrow uses the rotated local Y direction and one fifth of the model-box diagonal. Open segments and closed outlines preserve their respective point order.
- Spatial queries: Every supplied frame is visited in declaration order. There is no culling, nearest query or ambiguity about which frame supplies a corner.
- Coupling: The optional placement and local rotation determine one matrix per frame. The same matrix maps the arrow and all outline points. Compare with independent point transforms on a rotated site and a translated hinge.
- Numerical decisions: A very wide box can overflow the diagonal before the share is applied. Quarter spans bound the intermediate norm by √3 times half the largest finite number. Check opposite extremes, empty bounds and ordered ids.
- Approximation: The arrow and supplied polygon use direct transformations. Compare displayed corner positions and lengths after composition. A null extent gives no evidence about the error of a nonempty outline.

[AutoMovieGeometryAffordanceMarks.test.ts](../../src/model/AutoMovieGeometryAffordanceMarks.test.ts#L18) specifies empty output and three unrelated frames with null extents. The earlier CI run predates the changes. The earlier record cites two passes. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For a polygon of V corners the outline prepares one point transform instead of V. The placement composer is created at most once per nonempty request. Geometry needs counts for an empty request and edited polygon, plus a fresh comparison after undo.

- satisfied: false

# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.color

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[color](../../src/model/AutoMovieGeometryAffordanceMarks.ts) selects the same sRGB integer as [markAffordances.ts](../../src/internal/affordance-marks/markAffordances.ts) from [AFFORDANCE_MARK_COLORS.ts](../../src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts). The undefined joint kind selects the site entry. A legend can ask for the color without producing a mark.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One key lookup suffices. Reading bounds, composing frames, constructing meshes or measuring masses would be extraneous.
- Shape construction: There is no generated surface. Verify agreement between the legend value and both arrow and outline records.
- Spatial queries: The key comes from the declared kind and never from a spatial match. There is no hierarchy or tie.
- Coupling: Both clients share the palette. Check the undefined kind and every declared joint kind independently of placement and label.
- Numerical decisions: Expected integers are `0x1a1a1a`, `0xe377c2` and `0x7f7f7f` for site, hinge and slider. Exact comparison detects a changed assignment as well as a duplicate value.
- Approximation: No transfer function or interpolation is applied. The comparison concerns stored sRGB integers before display conversion.

[AutoMovieGeometryAffordanceMarks.test.ts](../../src/model/AutoMovieGeometryAffordanceMarks.test.ts#L8) checks exact values and distinctness. The neighboring frame case supplies the emission path. The earlier record cites two passes. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The table is constant data and holds no request result. K calls need K indexed reads without allocating K marks. Geometry lacks current comparison against the colors on emitted outline records.

- satisfied: false
