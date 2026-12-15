# Rounded rectangle profiles

[Issue #5162](https://github.com/samchon/automovie/issues/5162) covers panels whose drawings prescribe outer spans and one circular corner radius. A superellipse does not fix either the tangent stations or the radius.

Use [AutoMovieCoreGeometry.roundedRectangleProfile](../../packages/core/src/geometry/AutoMovieCoreGeometry.ts) with dimensions in metres. For a 600 by 400 mm panel with R30 corners, pass `{ width: 0.6, height: 0.4, radius: 0.03, segments: 4 }`. The four chords per quadrant stay within 0.577 mm of the arc. Extrude the resulting XY ring along Z. For a horizontal panel, rotate the mesh by a quarter turn around X and use the same points as `(x, 0, y)` in the upper face's local extent. The [rotated support case](../../packages/core/src/internal/mesh-building/roundedRectangleProfile.test.ts) shows both transforms.

## Construction

The [three.js box construction](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/examples/jsm/geometries/RoundedBoxGeometry.js) offsets a smaller box by the corner radius. In a plane, the inset is half the span minus the radius along each axis. Panel thickness places no limit on a planar radius. The profile rejects a radius exceeding either half-span so callers can detect inconsistent dimensions.

[EllipseCurve](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/extras/curves/EllipseCurve.js) and [Curve.getPoints](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/extras/core/Curve.js) sample equal angle increments on a circle. [The profile generator](../../packages/core/src/internal/mesh-building/roundedRectangleProfile.ts) evaluates one quadrant and reflects its samples. A tangent on a reflection axis appears once. At maximum radius this produces a stadium or a circle. The 4096 segment limit per quadrant follows the full-turn budget in [grid admission](../../packages/core/src/internal/solid-construction/admitConstructionGrid.ts).

## Error and cost

For radius `r` and `n` segments per quadrant, the maximum distance from chord to arc occurs at the midpoint. Its value is `2 r sin²(pi / (8 n))`. Increase `n` until this falls within the required tolerance. Keep the full rectangle for conservative passage bounds. The inscribed polygon leaves space inside the analytic corners.

Generation uses linear time and storage for the points and their weld cells. [Extrusion](../../packages/core/src/internal/mesh-building/extrudeProfile.ts) and support queries still call the convex hull reader, whose [duplicate removal](../../packages/core/src/internal/convex-hull/hullQueries/dedupeXZ.ts) takes quadratic time on distinct points. Avoid oversampling.

## Mesh resolution

Keep distinct profile vertices in separate [1 nm weld cells](../../packages/core/src/internal/mesh-topology/weldMeshCorners.ts). A 2 × 1 m section with a 0.4999999999 m radius leaves 0.2 nm between tangencies. At two chords per quadrant the old extrusion reported a watertight mesh with eight degenerate triangles. Check the degenerate count alongside closure and signed volume.

Since `220f17728e`, the generator rejects a cell collision before extrusion. A 1.2 nm straight in the same section retains both tangencies. The [profile tests](../../packages/core/src/internal/mesh-building/roundedRectangleProfile.test.ts) also compare the transformed upper rim with the support boundary and plane. All ten profile, extrusion and hull tests passed locally on 2026-12-15 at 15:23 KST.
