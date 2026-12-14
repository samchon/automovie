# Runner, host and human test coverage

The [campaign index](performance-5159.md) separates historical timings from verification of the combined changes. Use the following boundaries to distinguish a runner failure from a regression in the operation under test.

## Runner and host isolation

| Boundary | Case to verify | Revision |
| --- | --- | --- |
| Vitest cache | Two concurrent runs must use different directories under the Vite cache root. Closing one instance must leave the other instance's bundle intact. | `c123a14e0d` |
| CLI imports | Resolve a junction and its target to the same native real path. Unlink the junction before removing the test production. | `13feac2035`, `85ee816d7d` |
| Capture digest | Change a package under a global module folder. Check the digest in a child without inherited `NODE_OPTIONS`, `NODE_PATH` or `TTSX_*` settings. | `d0f48ff9da` |
| Gallery | Check placement, bird walking, refused subjects and an uninstalled law through the playground entry point. | `f221fc996d`, `00d42951b4` |
| Website | Refuse an unseated shift in the profile worker. Bake and hydrate from the same profiled tracks. Check the ESM entry point separately from the CommonJS build. | `ee553685f4`, `ccade843c1`, `087473b6c0` |

## Human geometry

An exact secant root exposed a failure in `humanHeadMathOutermost`. Keeping the root as the outer endpoint made every later step return to it. The inner endpoint remained about 0.000003 mm short of the crossing, outside the 0.0000000001 mm tolerance. The fix in `2eb6f49a8c` returns the root immediately, as SciPy does in [Brent's method](https://github.com/scipy/scipy/blob/e29dcb65a2/scipy/optimize/Zeros/brentq.c). The ellipsoid case derives the far crossing independently.

| Cases | Independent checks | Commits |
| --- | --- | --- |
| Seam and feature template | Recover polynomial jets and sphere curvature. Check value, slope and bend just inside the footprint boundary. | `feca189b70`, `c20a44c53f`, `4ede44f035` |
| Foot, landmark and digit guides | Check smoothing, sector phases, the dividing plane, web depth and mirror symmetry. DigitRing exercises the seam knots. | `49427a3b52`, `faf6023261`, `fe8d90c773`, `69ae517325`, `eaebf3e8ae` |
| Body and trunk | Check the BodyStrip point spline, conic translation, trunk quadrants, loop winding and point containment. | `78cc59e686`, `1de3b4a32b`, `a61fe93b42`, `c5fab5456c` |
| Loft and sampling | Compare aperture distance with a scan. Check monotone interpolation, arc endpoints, regular polygon girth, retained extrema and knot thinning. | `eb2127afd0`, `4873609062`, `efd055199f`, `ea31ce227e`, `f167aa4853` |
| Capture probes | On a flat tube and boxes, check probe order, millimetre conversion, mirrored hulls and precedence of outside-hull over filled. | `2e52d81a79` |

The monotone cubic suite checks interpolation and absence of overshoot. The harmonic mean in [SciPy's slope calculation](https://github.com/scipy/scipy/blob/e29dcb65a2/scipy/interpolate/_cubic.py) informed the design. Matching its individual slopes would constrain valid implementations.

Capture still needs to exercise the assembled BodyStrip surface, joins, hands, surface normals, merged roots and F1-specific builders. A synthetic probe test cannot establish the appearance of a captured mark.

## Verification history

The test author reported premature local runs after the merge at `546d5aa0c1` on December 15, 2026. HeadMath ran at 02:37:13, 02:37:29, 02:38:07 and 02:38:37 KST. The head directory ran at 02:40:56 KST with 20 files and 104 tests. FeatureTemplate ran once. The statements in `49427a3b52` and `faf6023261` about no runs apply only to their own suites.

The combined revision still needs CI coverage, including the revised edge bounds, deterministic powers and suites added from `49427a3b52` onward. A missing `./heldAbduction` import in `human-seating/prepare.ts` blocked the earlier profile test. Check the website separately because the shared type watch excludes it.
