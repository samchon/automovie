# Automated tests

Test public operations across builds, sexes, ages and proportions. For operations independent of the person, vary shape and size.

Test unpublished capture and preparation tools through their module exports.

## Unit tests

Use the smallest synthetic or analytic input that exercises each operation. Check [complete figures](skin.md) separately. Apply the [comparison rules](../../../../../.agents/skills/development/testing/unit.md) to the final form and findings.

- Require bilateral symmetry only for symmetric inputs.
- Change each authored measurement, including on one side alone, and verify the intended change. Where connectivity is shared, compare positions, indices and winding on unchanged regions and check an explicit symmetric right side against the default reflection.
- For operations that reuse working storage or per-fit tables, compare nested and successive calls with independent evaluations and verify no state leaks across calls or fits.
- In separate reusable measurement and rig queries, test single-side edits and undo against fresh preparations, verifying that unrelated prepared stages are preserved and dependent stages recompute.
- Check [hinge weights](../construction/rig.md#skin-that-bends) under these conditions:
  - scaling and mesh refinement
  - straight-shaft preservation
  - peak-flexion orientation
  - clearance and pressed girth on the stored skin
  - independent fold computation when bilateral vertex correspondence breaks
- Use [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) to verify bounded, single-pass preparation and require polygon-only requests to skip skin preparation.

## Running checks

Follow the [run rules](../../../../../.agents/skills/development/testing/running.md) for local checks and CI. For changes to the body, skeleton, placement or contacts, include the affected motion compiler and declaration cases within local limits and their full suites in CI.

Verify types under [type checking](../../../../../.agents/skills/development/testing/running.md#type-checking) before trusting changed capture or inspection tools.
