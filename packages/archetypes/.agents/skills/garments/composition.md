# Compose a cut

Use a [family](../construction/family.md) of cloth pieces for any covering that must fit a surface.

Keep the cut, grain, seams and material fixed when fitting a garment to a support. Change only placement and deformation during fitting. Resizing requires a new cut.

Combine pieces that stay sewn together with `AutoMovieArchetypeGarment.draft`. Give independently worn items separate layers.

## Choose a piece

| Construction | Builder |
| --- | --- |
| Panel of an unlisted shape | `AutoMovieArchetypeGarment.panel` |
| Local outline sewn into a cut | `AutoMovieArchetypePatch.patch` |
| Turns around a ring | `AutoMovieArchetypeWrap.wrap` |
| Suspended panel | `AutoMovieArchetypeDrape.sling` |

Name the edges of each free opening.

## Join blocks

Give each repeated component a distinct ID with `AutoMovieArchetypeGarment.block`. Keep port keys and references to other components unchanged.

Pass the returned block directly in `parts`. Wrapping it again as `{ id, part }` prefixes its local names twice.

Give `AutoMovieArchetypeGarment.join` the matching ports from the named blocks in stitch-loop order. It reverses the second port's span order and each span's direction. Include the join alongside both blocks in `parts`.

## Choose fabric

Cite sources for stiffness, density, thickness and limits. Replace preset estimates in `AutoMovieArchetypeGarmentFabric.declare` with measurements of the chosen cloth as they become available.
