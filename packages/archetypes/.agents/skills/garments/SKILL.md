---
name: garments
description: Declares garments and checks their cut, fit and dressing through the SDK.
---

# Garments

Declare the cut and its requirements here. The compiler drafts, fits, drapes and checks it.

A garment is a [family](../construction/family.md) whose parts are pieces of cloth. Keep the cut, grain, seams and material with the item, independent of its wearer. Fitting changes its placement and deformation on a support. Resizing creates a new cut. The production names the wearer, cut references and layer order in its dressing.

Declare the [pieces and seams](pattern.md), the fabric's measured stiffness, density, thickness and limits with their sources, the [support states and closures](fit.md#supports), and the skin to cover with its opening margins.

Then check the garment under [Fit](fit.md).
