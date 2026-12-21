# Write a garment

A garment is a [family](../construction/principle.md) whose parts are pieces of cloth.

Give each garment its own identity, including when two items share a cut. Keep the cut, grain, seams and material with the item, independent of its wearer. Fitting changes its placement and deformation on a support. Resizing creates a new cut.

Declare garments in metres with +Y up. On the neutral individual, +X points to the wearer's left and +Z to the front.

## Write the declarations

1. Name the required [wearer measurements](pattern.md#measure-the-body) by reference and state the style's signed ease for each quarter at every measured level.
2. Declare the [pieces](pattern.md#draft-the-cut).
3. Declare the [seams](pattern.md#seams).
4. Declare the fabric.
5. Declare the [support states and closures](dressing.md#define-support-states).
6. Declare the skin to cover.
7. Return the cut declaration. The production names the wearer, cut references and layer order in its dressing.
8. Check the [declaration](../verification/declarations.md) and verify [passage, supports and wear](dressing.md) through the SDK.

| Declaration | State | Compiler result |
| --- | --- | --- |
| Piece | Stitch line relations to the arcs and ease, grain, outer face, darts and allowances | Sampled curves, cut line, areas and outline checks |
| Seam | Paired runs, direction and notches | Matched stitches and sewn mesh |
| Fabric | Measured stiffness, density, thickness and limits with their sources | Strain and forces |
| Support | Load-bearing regions and required clearance | Settled shape and support loads |
| Coverage | Required skin patches and opening margins | Covered, uncovered and undecided areas |

The Human compiler queries read the wearer's sections at the anatomical bind, draft the cut and fit it at rest. They check contact with skin, self and other layers.

Place the files [as for any family](../construction/family.md#place-the-files).
