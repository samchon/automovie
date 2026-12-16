# Garment fit

## Correspondence

Bind each supported point to the intended anatomical region and side in the reference pose. Record the skin revision, ordered triangle corners, barycentric weights and outward offset. Evaluate the offset on the posed surface. Rebind after a topology change. Leave spans between supports free to bridge folds.

Define the skin patches each panel must cover and the permitted opening margins. Trace outward from the skin and check that the intended panel covers the patch within its allowed distance and layer order. Refine near openings and folds. Report uncovered and unresolved areas separately.

## Contact

Check cloth against the body, other layers and itself separately, even where coverage passes. Test edges against opposing triangle interiors even when all vertices clear the surface. Check for cloth wholly inside a closed obstacle too.

Check vertex–face and edge–edge distances through the swept interval on both moving surfaces. Include thickness and required clearance. Bound motion between samples and subdivide uncertain intervals. Retain the worst pair, time and [separation witnesses](../verification/fit.md).

After a correction, recheck the whole garment for contact, layer order, seam error, strain and coverage. Moving one panel can pull a distant opening out of place.

## Retention

Judge dimensional fit, retention and pressure separately. Release temporary pins and track band and hem displacement against the same skin landmarks through the wearer's actual motion and return. A prescribed attachment cannot establish frictional retention.

For pressure, measure normal reaction per contact area and report peaks separately from the mean. Without calibrated [material response](material.md) and contact forces, leave pressure unverified.
