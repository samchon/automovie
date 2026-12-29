# Visual detail

Keep dimensions, physical cells, ports, joint axes, contact sites, masses and inertia identical in both modes.

Specify a facet count only when the design requires that number of sides or pieces. Let the compiler choose facets for round surfaces.

## Parts

Declare each solid's physical shape in `element` and its detailed surface in `drawing` in the same local frame. Without a drawing, both modes show the physical shape.

Choose `detail` only on a part use or copy. Omission inherits the enclosing choice and defaults to `"low"`.

Use `AutoMovieArchetypePart.seam` for compatible drawn boundaries on one rigid link. The seam appears only when both ends use `"high"` detail. It provides no structural connection.

## Whole models

Expose `detail` on the family and default to `"low"`. In that mode, return the original surfaces before constructing drawings.

In `"high"`, pass all replacements to `AutoMovieArchetypeDetail.apply`. An empty `drawings` list selects the original surfaces.

## Smooth surfaces

Sketch successive 2D profiles along the solid with `AutoMovieArchetypeSketch.section`. Bind the profiles to the dimensions locating joints and contacts.

Declare the drawing with `AutoMovieArchetypeSketch.loft`. Leave interpolation and meshing to the compiler.
