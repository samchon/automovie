# Garment fit

These checks apply to the fitting services of `@automovie/human` and the cloth contact of `@automovie/physics`. Use a placement method only within its documented assumptions. Ground its algorithm and parameters in a source or a recorded in-house measurement sweep. Report a method that has neither instead of inventing an initial placement.

## Correspondence

Bind each support at rest to the intended anatomical region and side as a surface attachment that follows the deforming skin, with an outward offset.

Evaluate the offset on the posed surface. Rebind after a topology change. Leave unsupported spans free to bridge folds.

## Placement

Use the first placement only to start the solve. A clear placement can still shear, so judge fit after the cloth settles. Before releasing the cloth, check its winding, skin clearance and self contact.

### Hanging cloth

For a skirt, start each point no closer than the widest support at or above its level in the same horizontal direction. The cloth can then fall past a projection into folds. Pull a point in only when its straight distance from the nearest held point exceeds the shortest sewn path between them at the permitted extension.

### Wrapped rows

For trousers, place each sewn row around the convex hull of the body section at its level. Offset the hull outward by the sewn girth minus the hull perimeter, divided by $2\pi$, so the row keeps its length. If that offset is below the starting standoff, use the standoff and expect the row to start stretched.

Keep each torso point's share of the sewn arc between centre front and centre back. From the fork down, give each leg its own row measured from the inseam.

## Coverage

Define required skin patches and opening margins. Trace outward from the skin to the intended panel. Check distance and layer order.

Project outward-facing cloth onto each skin face within the allowed distance. Count overlapping projections once. Check every intervening layer, including folds facing back toward the body. Centroid samples can miss a narrow opening.

Refine near openings and folds. Report uncovered and undecided areas separately. Show fitted layers only when coverage succeeds for the displayed pose.

Clip a partially required face at the material boundary. Choose interior witnesses from the clipped corners. A witness computed in the original triangle can lie outside the required patch. Preserve narrow gaps when resolving roundoff along shared edges.

## Contact

Check cloth against the body, other layers and itself separately, including where coverage passes. Test edges against opposing triangle interiors, including when all vertices clear the surface. Check for cloth wholly inside a closed obstacle.

Bound vertex–face and edge–edge distances over each whole swept interval. Include the motion of both surfaces, thickness, required clearance and numerical error. Report an undecided interval if the bound cannot establish clearance.

Keep the worst pair, time and [separation witnesses](../verification/fit.md).

Check signed area throughout each linear step. Its projection onto the preceding face normal is quadratic in time. Subdivide ambiguous rotations and track signed hinge angles across the fold. A face can turn past the original radial direction without reversing its winding.

On a failed sweep, restore the last certified state, discard its rejected momentum and shorten the trial. Count each attempt against the same solve budget.

After a correction, recheck the whole garment for contact, layer order, seam error, strain and coverage. Moving one panel can pull a distant opening out of place.

## Retention

Judge pressure apart from fit. Release temporary pins before the [final check](#final-check). A prescribed attachment cannot establish frictional retention. `@automovie/kinematics` checks retention as the wearer moves.

Track the same two material points across each step. Friction opposes their relative tangential travel. Common translation must dissipate no energy.

For pressure, distribute compressive reactions by the contact weights and divide by the corresponding deformed area. For a linear triangular sheet, each corner contributes one third of the face area. Separate prescribed support loads from skin reactions. Compare peaks and means under refinement. Without calibrated [material response](material.md) and contact forces, leave pressure unverified.

## Final check

Judge the positions to be delivered, after converting them to world coordinates. A trial during the solve may come closer to the skin than the required clearance but must never cross it. The delivered pose must meet the full clearance against the whole skin, including parts the starting supports omit, such as the arms.

Find the contacts again at the delivered pose. Solve for their compressive forces from the current normals. Recompute any sliding friction from the current slip. Reactions computed on the solver's frozen contact planes cannot prove support at the new contacts. Require the recovered forces to balance every free particle within the residual limit.
