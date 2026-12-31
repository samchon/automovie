# Compose a cut

Compose cloth pieces in a garment template for any covering that must fit a surface, using only shared interface declarations, public garment primitives and other public templates without cycles.

Keep cut, grain, seams and material fixed when fitting a garment to a support; change only placement and deformation, and make a new cut to resize.

Draft sewn pieces into one `IAutoMovieGarmentDeclaration` through the public garment draft primitive. Put independently worn items in separate dressing layers.

## Choose a piece

Select the public garment piece primitive matching the cut: flat panel, strip, tube, strap, local patch outline, wound wrap or suspended sling.

Name the edges of each free opening.

## Join blocks

Give each repeated component a distinct ID as a scoped garment block, keeping port keys and references to other components unchanged.

Pass each returned block directly in `parts` without wrapping it again as `{ id, part }`.

Join matching ports from named blocks in stitch-loop order through the public garment seam join primitive, letting it reverse the second port's span order and span directions, and include the join alongside both blocks in `parts`.

## Choose fabric

Cite sources for stiffness, density, thickness and limits. Replace default estimates in the public garment fabric primitive with measurements of the chosen cloth when available.
