---
name: garments
description: Declares garments and checks their cut, fit and dressing through the SDK.
---

# Garments

A garment is a [family](../construction/family.md) whose parts are pieces of cloth. Declare its pieces and seams, the fabric's measured stiffness, density, thickness and limits with their sources, its supports and closures, and the skin to cover with its opening margins. The compiler drafts, fits, drapes and checks it.

Keep the cut, grain, seams and material with the item, independent of its wearer. Fitting changes its placement and deformation on a support. Resizing creates a new cut. The production names the wearer, cut references and layer order in its dressing.

## Measure the body

Reference wearer measurements without copying or estimating them.

- At each level in the reference pose, reference the four skin arcs between center front, center back and both sides. Dividing girth into quarters loses front fullness and left–right differences.
- Reference intermediate levels, and continue below the widest named landmark to the hem. Around both legs, distinguish the outer envelope from the two separate skin loops.
- State the signed ease of each arc, which is the relaxed sewn length minus the reference length, and whether that length runs along the skin or along the worn cloth, since a panel can bridge a hollow.

## Draft the cut

- Relate each stitch line to the arcs and ease with darts and folds closed, and declare seam and hem allowances separately. Mark the outer face and grain on each piece.
- When an arc falls short at a measured level, widen only its quarter, to the least width that meets every level.
- When the front and back runs from the reference level differ, move both faces by half the difference so that the side seams are equal, and leave no quarter without width.
- Redraft when proportions change. Grade by uniform scaling only if widths, rises and seam runs share one scale factor.
- Declare each seam's runs in sewing order, with corresponding notches on both stitch lines.
- Where a hem band, cuff or trim is cut from another cloth, such as ribbing, make it its own piece and declare its `fabric` and `plies` on that piece rather than altering the whole garment's cloth.

## Supports and solid parts

Declare where the item rests on a hanger, where it can be gripped and which regions support it when worn, and for each closure the joined edges and free opening. Grip, release and fastening belong to the motion SDK.

- Declare stiff fasteners and hardware (buttons, zipper sliders, buckles, rivets) as `solids` (`IAutoMovieGarmentSolid`) fixed to their sites, with shape, offset, turn, mass and material. Every site named for a fastener carries its solid so that a hand closing on the site takes the real part.
- Where a solid travels as closures shut, such as a zipper slider climbing along its teeth, declare the ordered `stops` on its site (`{ closure, at }`) so closing carries both the site and its solid to the last shut stop.
- Mark unmeasured default fastener sizes, densities and finishes as estimates (`ESTIMATE`) that an author can replace through the family's parameters.

## Check the fit

Judge fit through the SDK after the cloth settles, on the delivered pose and against the whole skin, including parts the starting supports omit, such as the arms.

- **Coverage:** require uncovered and undecided areas to be reported separately, including behind folds and at narrow openings.
- **Contact:** check cloth against the body and the other layers separately, and against itself where the garment states it. An undecided pair leaves clearance unverified.
- **Dimensions:** check arc by arc, also between draft levels, because spare width on the back can hide a short front panel in the total girth.
- **Support:** release temporary pins first. The grip must bear the item without the hanger, and the wearer and closures without the grip.
- **Dressing:** check an opening, such as a waistband pulled over the hips, against the section's shape and the layers between, and not by its perimeter alone.

After changing one piece, recheck the whole garment, because moving one panel can pull a distant opening out of place. Repeat on a second wearer with the same cut.
