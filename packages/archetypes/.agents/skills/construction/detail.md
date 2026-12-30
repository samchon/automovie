# Visual detail

Keep dimensions, physical cells, ports, joint axes, contact sites, masses and inertia identical in both modes.

Specify a facet count only when the design requires that number of sides or pieces. Let the compiler choose facets for round surfaces.

## Parts

Declare each solid's physical shape in `element` and its detailed surface in `drawing` in the same local frame. Expect the physical shape in both modes without a drawing.

Choose `detail` only on a part use or copy. Omit it to inherit the enclosing choice or default to `"low"`.

Use `AutoMovieArchetypePart.seam` for compatible drawn boundaries on one rigid link. Expect a visible seam only when both ends use `"high"` detail. Never rely on a seam for structural connection.

## Whole models

Expose `detail` on the family and default to `"low"`. In that mode, return the original surfaces before constructing drawings.

In `"high"`, pass all replacements to `AutoMovieArchetypeDetail.apply`. Pass an empty `drawings` list to retain the original surfaces.

## Smooth surfaces

Sketch successive 2D profiles along the solid with `AutoMovieArchetypeSketch.section`. Bind the profiles to the dimensions locating joints and contacts.

Declare the drawing with `AutoMovieArchetypeSketch.loft`. Leave interpolation and meshing to the compiler.

## Sweeps

For a sweep spine, give points in meters or elliptic arcs in the local XY plane at zero Z. Permit a single arc. Require at least two distinct points after expansion. Declare stations as fractions of the total chord length. Leave expansion and cumulative chord lengths to the compiler.

Choose the base frame with the sweep's `orientation`. Use the default `"transported"` to carry the axes along the bend. Use `"fixed"` to retain their starting directions as the section center follows the spine.

Omit a station's `rotation` to use its base frame. In either mode, specify a section orientation in the model frame with a unit quaternion or `{ axes: [xDirection, yDirection] }`. Use nonzero, noncollinear directions. Give X first and let the compiler remove the component along X from the second direction to fix Y.

Between stations, check the turn relative to the base frame at each point. Allow a varying angular rate. Beyond the outer stations, require the relative turn to hold.
