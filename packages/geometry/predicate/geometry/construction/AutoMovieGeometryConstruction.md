# src/geometry/construction/AutoMovieGeometryConstruction.ts#AutoMovieGeometryConstruction.markConstructionCurves

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The input is the sampled curves of a loft and the path of the object that holds the form. The result is one inspection mark per curve, a headless record that needs neither a scene nor a graphics library. Geometry builds the lofts, and drawing the marks stays with Render.

[markConstructionCurves](../../../src/internal/solid-construction/markConstructionCurves.ts) reads a curve's id, kind, points, closure and flag. The kinds are the closed section, the guide and the axis, which every loft has. Their labels and colours depend on the kind alone, so no form is named. A form at the scene root passes an empty path, and any other object passes its own.

[Line 8](../../../src/geometry/construction/AutoMovieGeometryConstruction.test.ts#L8) covers the three kinds, open and closed curves, a flagged curve and both sorts of path. It passed locally.

`src/geometry/construction/AutoMovieGeometryConstruction.test.ts#marks every kind of curve under the object that its form was built into`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One mark is formed per curve. The points are passed on as they are, so the work does not grow with their number, where copies would visit each. No mesh or mass is requested or built.
- Shape construction: Not applicable. The marks show curves that already exist, and none is sampled.
- Spatial queries: Not applicable. A mark is addressed by its path, not by a position.
- Coupling: Not applicable. No curve affects the mark of another.
- Numerical decisions: Not applicable. The kind selects a label and a colour from a fixed table. No coordinate is read.
- Approximation: None is made. The coordinates and the closure are those of the given curve, bit for bit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The marks share the point arrays of the curves, so there is no second copy to keep equal. Nothing in a mark takes longer to form than to look up, so none is kept. A form built elsewhere gets new marks over the same points, and a rebuilt form brings its own curves.

- satisfied: true
