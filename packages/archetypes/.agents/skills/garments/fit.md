# Garment fit

## Correspondence

Bind each support to the intended anatomical region and side at rest. Record skin revision, ordered triangle corners, barycentric weights and outward offset.

Evaluate the offset on the posed surface. Rebind after a topology change. Leave unsupported spans free to bridge folds.

## Coverage

Define required skin patches and opening margins. Trace outward from the skin to the intended panel. Check distance and layer order.

Project outward-facing cloth onto each skin face within the allowed distance. Count overlapping projections once. Check every intervening layer, including folds facing back toward the body. Centroid samples can miss a narrow opening.

Refine near openings and folds. Report uncovered and unresolved areas separately.

## Contact

Check cloth against the body, other layers and itself separately, even where coverage passes. Test edges against opposing triangle interiors even when all vertices clear the surface. Check for cloth wholly inside a closed obstacle too.

Track vertex–face and edge–edge distances over each swept interval. Include thickness and required clearance. Bound both surfaces' motion and subdivide uncertain intervals.

Keep the worst pair, time and [separation witnesses](../verification/fit.md).

Check signed area throughout each linear step. Its projection onto the preceding face normal is quadratic in time. Subdivide ambiguous rotations and track signed hinge angles across the fold. A face can turn past the original radial direction without reversing its winding.

On a failed sweep, restore the last certified state, discard its rejected momentum and shorten the trial. Charge each attempt to the same solve budget.

After a correction, recheck the whole garment for contact, layer order, seam error, strain and coverage. Moving one panel can pull a distant opening out of place.

## Retention

Judge dimensional fit, retention and pressure separately. Release temporary pins and track band and hem displacement against the same skin landmarks through the wearer's actual motion and return. A prescribed attachment cannot establish frictional retention.

For pressure, measure normal reaction per contact area and report peaks separately from the mean. Without calibrated [material response](material.md) and contact forces, leave pressure unverified.
