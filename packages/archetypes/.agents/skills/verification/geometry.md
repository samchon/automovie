# Finished forms

Recover dimensions independently from finished surfaces at contrasting proportions. Trace each changed measure through joints, sites and silhouettes in both [detail modes](../construction/detail.md).

Hold seed, dimensions and joint poses fixed across modes. Verify identical physical results throughout joint travel.

Check the high-detail silhouette against the declared profiles at every size.

For a requested seam, verify continuity within its declared limits when both ends use high detail. With one end in low detail, check that the compiler reports the unmet request and retains the separate surfaces.

## Travel and clearance

Exercise each advertised use with its intended counterpart through the full joint range. Check the moving side's direction and its sites at both limits and the midpoint.

Measure separation after placement. Check joins for gaps and inset beyond the declared depth. Check swept solids of crossing parts, including material beyond the contact sites.

Mark a pair undecided if its bounds straddle the minimum. Mark skipped pairs unverified.

## Visual approximations

Apply `IAutoMovieVisualApproximationPolicy` to the composed result. Limit the shortest orientation difference to 0.5 degrees. Include twist unless unconstrained.

Measure position error by the length of the displacement in one local frame. Limit it to 0.5% of the feature's reference extent.

Limit absolute size error to 0.5% of the reference magnitude.

Never use the whole object's size in place of a nonzero feature measure.

For zero references, document a positive characteristic extent of the feature or its owner. Never use scene size or distance from the origin.

Keep topology, contacts, clearances, event timing and discrete choices exact. Honor tighter caller limits.
