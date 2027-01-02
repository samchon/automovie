# Finished forms

Recover dimensions independently from finished surfaces at contrasting proportions. Trace each changed measure through joints, sites and silhouettes in both [detail modes](../construction/detail.md).

Hold seed, dimensions and joint poses fixed across modes and verify identical joint frames and attachment positions throughout joint travel.

Check the high-detail silhouette against declared profiles at every size. For a requested seam, verify continuity within declared limits when both ends use high detail. With one end in low detail, verify that the compiler reports the unmet request and keeps separate surfaces.

## Travel and clearance

Exercise each advertised use with its intended counterpart through full joint range. Check moving direction and sites at both limits and midpoint.

Measure separation after placement, checking joins for gaps or excess inset and swept solids of crossing parts including material beyond contact sites. Mark a pair undecided if its bounds straddle the minimum and mark skipped pairs unverified.

For a fixed internal way, test travel in both directions through the public composition, verifying declared passage directions when open and blocking when any gating joint closes. For paired fittings across an entrance, verify matching sites, leaf order and motion on both sides. For a garment dressing, follow [fit verification](../garments/fit.md).

## Visual approximations

Apply `IAutoMovieVisualApproximationPolicy` to the composed visual result. Limit shortest orientation difference to 0.5 degrees (including twist unless unconstrained), local-frame displacement to 0.5% of the feature's reference extent and absolute size error to 0.5% of reference magnitude.

Never substitute whole-object size, scene size or distance from origin for a nonzero feature measure. For a zero reference, document a positive characteristic extent of the feature or its owner. Keep topology, contacts, clearances, event timing, discrete choices and tighter caller limits exact.
