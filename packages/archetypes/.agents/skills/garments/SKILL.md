---
name: garments
description: Composes garments and other coverings and checks their fit together.
---

# Garments and coverings

Use a [family](../construction/family.md) of cloth pieces for clothing or any other covering that must fit a surface. Keep the cut, grain, seams and material independent of the wearer. Fitting changes placement and deformation on a support. Resizing creates a new cut.

## Compose a cut

Combine pieces that stay sewn together in one cut with `AutoMovieArchetypeGarment.draft`. Give independently worn items separate [layers](#combine-layers).

- Use `AutoMovieArchetypeGarment.panel` for an unlisted shape. Name the edges that form each free opening.
- Give each repeated component a distinct id with `AutoMovieArchetypeGarment.block`. Use the returned block directly in `parts`. Wrapping it again as `{ id, part }` would prefix its local names twice. Keep port keys and references to other components unchanged.
- Give `AutoMovieArchetypeGarment.join` the matching ports from the scoped blocks in their stitch-loop directions. It reverses the second port, including the order of its spans. Include the join alongside both blocks in `parts`.
- Choose a covering by how it fits. Use `AutoMovieArchetypePatch.patch` for a local outline, `AutoMovieArchetypeWrap.wrap` for turns around a ring or `AutoMovieArchetypeDrape.sling` for a suspended panel.
- Give the sources for the fabric's stiffness, density, thickness and limits. When starting from a preset in `AutoMovieArchetypeGarmentFabric.declare`, replace estimates with measurements of the chosen cloth as they become available.

## Measure the body

For a cut fitted to the body, reference wearer measurements without copying or estimating them. Use the following arc measurements where the cut encircles the body.

- At each level in the reference pose, reference the four skin arcs between center front, center back and both sides. Dividing girth into quarters loses front fullness and left and right differences.
- Reference intermediate levels, and continue below the widest named landmark to the hem. Around both legs, distinguish the outer envelope from the two separate skin loops.
- State the signed ease of each arc, which is the relaxed sewn length minus the reference length, and whether that length runs along the skin or along the worn cloth, since a panel can bridge a hollow.

## Draft the cut

- Relate each stitch line to the arcs and ease with darts and folds closed, and declare seam and hem allowances separately. Mark the outer face and grain on each piece.
- Declare the width of each short quarter as the least that satisfies its arc and ease at every measured level. Leave the other quarters unchanged.
- Require equal side seams and positive width in every quarter. When the front and back runs from the reference level differ, declare opposite adjustments of half the difference to the two faces. Leave the fit to the compiler.
- Redraft when proportions change. Grade by uniform scaling only if widths, rises and seam runs share one scale factor.
- Declare each seam's runs in sewing order, with corresponding notches on both stitch lines.
- Where a hem band, cuff or trim is cut from another cloth, such as ribbing, make it its own piece and declare its `fabric` and `plies` on that piece rather than altering the whole garment's cloth.

## Supports and solid parts

Declare where the item rests on a hanger, where it can be gripped and which regions support it when worn. State which edges each closure joins and which opening remains free. Choose the fastening by its construction, such as `AutoMovieArchetypeGarmentClosure.button` or `AutoMovieArchetypeGarmentClosure.zipper`. Grip, release and fastening actions belong to the motion SDK.

- Declare stiff fasteners and hardware (buttons, zipper sliders, buckles, rivets) as `solids` (`IAutoMovieGarmentSolid`) fixed to their sites, with shape, offset, turn, mass and material. Every site named for a fastener carries its solid so that a hand closing on the site takes the real part.
- Where a solid travels as closures shut, such as a zipper slider climbing along its teeth, declare the ordered `stops` on its site (`{ closure, at }`) so closing carries both the site and its solid to the last shut stop.
- Mark unmeasured default fastener sizes, densities and finishes as estimates (`ESTIMATE`) that an author can replace through the family's parameters.

## Combine layers

Combine the items worn together on one wearer with `AutoMovieArchetypeDressing.draft`. Order garments and other coverings from the skin outward, including intermediate layers.

- Give each occurrence of a cut a distinct layer id with `AutoMovieArchetypeDressing.layer`. Supply a complete garment declaration as `garment`. For example, use `AutoMovieArchetypePatch.draft` for a separate patch and `AutoMovieArchetypePatch.patch` for a block sewn into a larger cut.
- State the cut reference, placement, supports, opening passages and fastened closures for that occurrence.
- Declare the clearance from skin to cloth midplane for each layer. Allow for the thickness of intervening layers and the required gaps between them.
- Request coverage explicitly on the dressing, including any regions specified with a patch. Omitting `coverage` requests no judgement. Define each required region with its opening margins. In `by`, list the layer ids that may cover it together. State the permitted distance from the skin in `standoff`.

## Check the fit

Distinguish the flat cut from the starting shape on the wearer. Check seam alignment and initial placement before judging drape. For a close fit, check how the finished mesh follows the rig. Limit simulation to regions whose contact or drape the motion leaves unresolved.

Judge the delivered pose against the whole skin, including parts the starting supports omit, such as the arms. Where cloth settles, check the settled result as well.

- Check combined coverage by the named layers in each required closure state. Report uncovered and undecided areas separately, including behind folds and at narrow openings.
- Check clearance against the body and between every pair of layers separately. Check self-contact where the cut requires it. An undecided pair leaves clearance unverified.
- Check dimensions arc by arc, also between draft levels, because spare width on the back can hide a short front panel in the total girth.
- Release temporary pins before checking support. The grip must bear the item without the hanger, and the wearer and closures without the grip.
- Check each dressing opening, such as a waistband pulled over the hips, against the section's shape and the layers between, never by perimeter alone.

After changing one piece or layer, recheck the whole dressing. Repeat on a second wearer with the same cuts.
