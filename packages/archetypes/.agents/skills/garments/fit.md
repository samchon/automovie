# Garment fit

## Correspondence

Bind each support to the intended anatomical region and side at rest. Record skin revision, ordered triangle corners, barycentric weights and outward offset.

Evaluate the offset on the posed surface. Rebind after a topology change. Leave unsupported spans free to bridge folds.

## Coverage

Define required skin patches and opening margins. Trace outward from the skin to the intended panel. Check distance and layer order.

Project outward-facing cloth onto each skin face within the allowed distance. Count overlapping projections once. Check every intervening layer, including folds facing back toward the body. Centroid samples can miss a narrow opening.

Refine near openings and folds. Report uncovered and unresolved areas separately.

Clip a partially required face at the material boundary. Choose interior witnesses from the clipped corners. A witness computed in the original triangle can land outside the required patch. Preserve narrow gaps when resolving roundoff along shared edges.

## Contact

Check cloth against the body, other layers and itself separately, even where coverage passes. Test edges against opposing triangle interiors even when all vertices clear the surface. Check for cloth wholly inside a closed obstacle too.

Track vertex–face and edge–edge distances over each swept interval. Include thickness and required clearance. Bound both surfaces' motion and subdivide uncertain intervals.

Keep the worst pair, time and [separation witnesses](../verification/fit.md).

Check signed area throughout each linear step. Its projection onto the preceding face normal is quadratic in time. Subdivide ambiguous rotations and track signed hinge angles across the fold. A face can turn past the original radial direction without reversing its winding.

On a failed sweep, restore the last certified state, discard its rejected momentum and shorten the trial. Charge each attempt to the same solve budget.

After a correction, recheck the whole garment for contact, layer order, seam error, strain and coverage. Moving one panel can pull a distant opening out of place.

## Retention

Judge dimensional fit, retention and pressure separately. Release temporary pins and track band and hem displacement against the same skin landmarks through the wearer's actual motion and return. A prescribed attachment cannot establish frictional retention.

Track the same two material points across each step. Friction opposes their relative tangential travel. Common translation must dissipate no energy. Recheck the forces at the delivered contacts after any solve that reused earlier loads.

For pressure, distribute compressive reactions by the contact weights and divide by the corresponding deformed area. For a linear triangular sheet, each corner contributes one third of the face area. Separate prescribed support loads from skin reactions. Compare peaks and means under refinement. Without calibrated [material response](material.md) and contact forces, leave pressure unverified.
