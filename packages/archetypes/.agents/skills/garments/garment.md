# Write a garment

A garment is a [family](../construction/principle.md) whose parts are pieces of cloth.

Give each garment its own identity, including when two items share a cut. Keep the cut, grain, seams and material with the item. Fitting changes its placement and deformation on a support. Resizing creates a new cut.

## Write the declarations

1. Accept the wearer's [measured sections](pattern.md#measure-the-body) and the style's signed ease as parameters.
2. Declare the [pieces](pattern.md#draft-the-cut).
3. Declare the [seams](pattern.md#seams).
4. Declare the fabric.
5. Declare the [support states and closures](dressing.md#define-support-states).
6. Declare the skin to cover.
7. [Compile the declarations](../construction/family.md#compile-the-declarations) with the shared cloth services as their bases.
8. Check that the garment [exposes its work and holds no motion](../verification/declarations.md). Then check its [passage, supports and wear](dressing.md).

| Declaration | State | Service | Leave to the service |
| --- | --- | --- | --- |
| Piece | The control points of the stitch line as formulas of the arcs and ease, the grain, outer face, darts and allowances | [AutoMovieArchetypePattern](../../../src/models/garment/AutoMovieArchetypePattern.ts) | The sampled curves, the cut line, the areas and the check of the outline |
| Seam | The two runs, their direction and their notches | `AutoMovieCoreGarmentSeams` | The matched stitches and the sewn mesh |
| Fabric | The measured stiffness, density, thickness and limits, with their source | `AutoMovieCoreGarmentFabric` | The strain and the forces it causes |
| Support | The regions that bear the item and the required clearance | `AutoMovieCoreGarmentEquilibrium` | The settled shape and the support loads |
| Coverage | The required skin patches and opening margins | `AutoMovieCoreGarmentCoverage` | The covered, uncovered and unresolved areas |

`AutoMovieCoreGarmentContact` checks the cloth against the skin and itself, and `AutoMovieCoreGarmentLayers` against other layers.

Declare only supports at rest and a wearer at one pose. The settled shape on them is the only cloth shape a garment returns. Keep the steps of the solve inside the service.

Place the files [as for any family](../construction/family.md#place-the-files).
