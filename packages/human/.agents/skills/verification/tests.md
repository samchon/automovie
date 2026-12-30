# Automated tests

Test public operations across builds, sexes, ages and proportions. For operations independent of the person, vary shape and size.

Test unpublished capture and preparation tools through their module exports.

## Unit tests

Use the smallest synthetic or analytic input that exercises each operation. Check [complete figures](skin.md) separately. Apply the [comparison rules](../../../../../.agents/skills/development/testing/unit.md) to the final form and findings.

- Require bilateral symmetry only for symmetric inputs.
- Change each authored measurement, including on one side alone. Verify the intended change. For a part with fixed connectivity, compare positions, indices and winding. Check an explicit right side equal to the left against the default reflection.
- For [measurements](../construction/parameters.md#measurements) that reuse working storage, compare nested and successive calls with independent evaluations. Follow a section with relief by one without it.
- For a [section fit](../construction/parameters.md#fitting-a-section), follow a supplied tape at the same station with `radius`, `radiusUnwalled` or a tape without supplied terms. Try each first in a fresh trial, with and without a wall that limits the radius. Compare each operation with an independent evaluation of that operation.
- Count axial mark reads and angular tables written immediately after each operation. Require neither for a supplied tape and one pass over the marks for the first independent read. Reject full angular tables on scalar reads. Require one table per active peak on the first full tape without supplied terms, then no new tables for those peaks at other stations in the fit.
- Check the ordered terms for paired peaks, overlap, wraparound and both support endpoints. Include peaks with narrow support and peaks that cover the full circle. Vary the number of pairs. Change the heights and start a new fit. Check that no table carries over.
- Count depth spline constructions with the front or rear bearing first, with and without a wall. Read the center at another station before sampling the opposite bearing at the original station. Compare both radii and the full tape with fresh evaluations.
- Count side anchor, width and neck point reads across jaw sections. Compare with independently sampled points above and below the angle of the jaw, including the posterior blend. Change the fit and repeat.
- Check head depth against a curved surface just inside, on and just outside the silhouette. Distinguish a nearest point on the outline from a ray intersection. On re-entry, verify that the lookup returns to the visible surface.
- In the separate reusable rig query, change a joint range on one side, undo the edit and compare each pose, limit and finding with a fresh preparation. Check that an unrelated edit preserves the prepared [shoulder boundary](../construction/preparation.md#joint-frames). For a limb range edit alone, require updated constraints without refitting the jaw. Remove the central incisors and verify that the jaw runs again. Repeat the comparison after undo.
- In [raw construction](skin.md), require fresh calibration and jaw fitting on every call, including a limb range edit and undo.
- Compare [hinge weights](../construction/rig.md#skin-that-bends) at corresponding points after scaling and mesh refinement. Check that a straight limb retains its shape. At peak flexion, check triangle orientation, clearance and the girth of pressed sections together on the stored skin.
- Add an unmatched vertex that affects only the second of two mirrored folds. Compare both folds with independent calculations. Repeat after moving a paired vertex on one side without changing connectivity.
- Use work counts to verify bounded, single-pass preparation. Require polygon-only requests to skip skin preparation.

## Running checks

Follow the [run rules](../../../../../.agents/skills/development/testing/running.md) for local checks and CI. For changes to the body, skeleton, placement or contacts, include the affected motion compiler and declaration cases within local limits and their full suites in CI.

Check types before trusting changed capture or inspection tools.
