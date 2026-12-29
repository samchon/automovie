# Trace a defect

Apply the [age and coverage checks](screening.md#coverage) before every view. Use `pnpm capture` for the affected person.

For adults, inspect the suspect part alone in clay, then with its neighbors, then in the assembled skin. Use `pnpm capture:shape` for groups of parts. Add missing groups and identify parts with `mask`.

Limit a single-cause trial to the affected region and its controls. Select sample times in seconds with `--at`.

At each delivered resolution, compare matching anatomical sections on the original curves, assembled skin, bound skin at rest and posed skin. Check breadths, depths and lengths against the request even when girths agree.

Use the first discrepancy to select causes to test. Start with these examples.

| First discrepancy | Check |
| --- | --- |
| Part alone | Resolved measurements and [shape law](../construction/parameters.md#laws) |
| With a neighbor | Both profiles, [join or cut](../construction/regions.md#seams) and lining |
| With changed mesh spacing | Feature thickness, sampling and [mesh transfer](../construction/preparation.md) |
| After binding or posing | [Weights and corrections](../construction/rig.md#skin-that-bends) |
| After decoding | Compare against the [fresh preparation](../construction/preparation.md#archive-checks) for the same requested data |
| Finished appearance | Isolate [skin and hair](../construction/appearance.md) layers and the renderer in turn |
