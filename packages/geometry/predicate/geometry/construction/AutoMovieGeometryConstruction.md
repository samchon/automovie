# src/geometry/construction/AutoMovieGeometryConstruction.ts#AutoMovieGeometryConstruction.markConstructionCurves

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A section, guide or axis becomes one inspection polyline. The empty anchor keeps the local ID. A nested anchor prefixes that ID without changing points or closure.

Source and cases include [AutoMovieGeometryConstruction.markConstructionCurves](../../../src/geometry/construction/AutoMovieGeometryConstruction.ts), [markConstructionCurves](../../../src/internal/solid-construction/markConstructionCurves.ts) and [AutoMovieGeometryConstruction.test.ts, line 8](../../../src/geometry/construction/AutoMovieGeometryConstruction.test.ts#L8).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/construction/AutoMovieGeometryConstruction.test.ts#marks every kind of curve under the object that its form was built into`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For C curves with P points, create C marks, read C point-array references and copy zero coordinates. A deep-copy control visits P points for the same ordered marks. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Inspection marks borrow existing points. There are no new faces or joins.
- Spatial queries: Object paths select records without a geometric search.
- Coupling: The kind selects one legend entry. Anchor composition is independent of point coordinates.
- Numerical decisions: Metadata selection needs no exact predicates. Compare all three legend entries and the flagged state for both anchors.
- Approximation: The original polyline remains the authority. Preserve point references and closure.

The work comparison for `markConstructionCurves` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller retains the point arrays. Change only the anchor and require the new paths with the same point references, then restore it and compare against a fresh map. Current evidence does not establish the full reuse and invalidation comparison for `markConstructionCurves`.

- satisfied: false
