# Visual detail

Keep dimensions, physical cells, ports, joint axes, contact sites, masses and inertia identical in both detail modes.

Specify a facet count only when the design requires that exact number of sides or pieces. Let the compiler choose facets for round surfaces.

## Parts

Declare each solid's physical shape in `element` and its detailed surface in `drawing` in the same local frame. Expect the physical shape in both modes when `drawing` is omitted.

Set `detail` only on a part use or copy. Omit it to inherit the enclosing choice or default to `"low"`.

Use `AutoMovieArchetypePart.seam` for compatible drawn boundaries on one rigid link. Expect a visible seam only when both ends use `"high"` detail. Never rely on a seam for structural connection.

## Smooth surfaces

Sketch successive 2D profiles along the solid with `AutoMovieArchetypeSketch.section`, bound to the dimensions locating joints and contacts. Declare the drawing with `AutoMovieArchetypeSketch.loft` and leave interpolation and meshing to the compiler.

## Sweeps

Give sweep spine points in meters or elliptic arcs in the local XY plane at zero Z, allowing a single arc, with at least two distinct points after expansion. Declare stations as fractions of total chord length and leave expansion and chord lengths to the compiler.

Set `orientation` to `"transported"` (default) to carry base axes along the bend or `"fixed"` to retain starting directions. Omit a station's `rotation` to keep its base frame, or give a model-frame unit quaternion or nonzero noncollinear `{ axes: [xDirection, yDirection] }`. Verify that relative turn holds beyond outer stations and allow varying angular rate between stations.
