# Live human shape editing on a fixed mesh

[Issue #5154](https://github.com/samchon/automovie/issues/5154) requires the rest mesh, morphs and skeleton to move together during a parameter edit. The [public entry point](../../packages/human/src/skeleton/AutoMovieHumanParametricShape.ts) uses the existing triangle connectivity and skin weights. The [renderer](sparse-morphs.md) applies the resulting positions, normals, joint transforms and morph deltas.

## From native fields to material coordinates

Mode A evaluates the analytic wall at each vertex's material station. In `e559717c2b`, the native adapter builds axes and scale profiles from skeletal lengths and tissue measurements. It pins the shoulder profile on the trunk, blends root measurements into limb profiles, reflects paired axes and carries the toes with forefoot stretch relative to the reference lengths. Leaving face and chest reliefs active lets them scale with the wall. An exclusion would freeze those vertices.

Trimming can remove either end of a surface. The skin normalizes stations over the vertices that survive. Mapping those coordinates back to the entire analytic axis displaces even vertices far from the cut.

The evaluator uses the first available station interval in this order.

1. Use the explicit owner domain.
2. Read the master's bounds extracted from the original realization coordinates.
3. Recover the interval by projecting neutral vertices onto the axis within the search domain. The solver brackets roots over 64 intervals and bisects for 44 steps. Two trimmed regression passes reduce the influence of boundary offsets.

Recovery lets masters without explicit bounds use the same evaluator. It adds preparation work. Compare recovered intervals against known bounds on trimmed curved and jointed surfaces.

When checking the edited surface, read the scaled ray at `atan2(b sin φ, a cos φ)` for depth and breadth ratios `a` and `b`. The original polar angle selects a different material point under unequal scaling. An arm chain that starts at the humerus has its first turn at the elbow. Only a chain with a separate shoulder turn can hold that turn fixed as the upper arm length changes.

The evaluator groups identical stations per owner during preparation. During a drag it computes one axis frame and one scale pair per distinct station. A ring can share those results across its vertices. A cut with unique stations gets no such savings. Check the call counts independently of the elapsed time.

## Blending and transporting edits

Quintic Hermite bands join the analytic surfaces with second-order continuity. Mode B adds weighted basis displacements sampled in material coordinates. The neutral path reuses the reference axes and skeleton. Check positions, normals and morph deltas for bit identity at the reference fields, including a reference with changed foot length.

The tangent transfer in `9b241776cd` selects two neighbours per active vertex and stores position deltas and displaced target normals in the neutral local frame. During an edit it reconstructs the deltas in the new frame. The normal stretch is the geometric mean of the two tangent stretches. Test rigid motion, uniform scale and unit target normals separately.

## Skeleton checks

The [combined test run](https://github.com/samchon/automovie/actions/runs/49350451626) hit the 10-second setup limit. A stub that leaves the eye fixed cannot detect a missed cranial wall update. The [skeleton suite](../../packages/human/src/internal/parametric-shape/extractHumanNativeSkeleton.test.ts) in `403eaa2166` separates three comparisons.

| Quantity | Expected result |
| --- | --- |
| Unchanged chain frames against `AutoMovieHumanF1.nativeFrom` | Maximum origin and axis errors both equal zero. |
| Segment frames after the closed-form eye chamber shift | Maximum origin and axis errors both equal zero, including the eye. Vary `wall.headSkin` and require actual eye and head pivot motion. |
| Derived head and eye bone transforms | Allow at most 0.000001 m after millimetre conversion and parent-relative composition. |

Check that the head frame carries all three jaw landmarks together, including `facialJaw`. The 1.5 mm surface and caliper limit in the native adapter suite applies to a separate geometric comparison.

## Design references

The local checkouts under `D:/github/contributions` informed these choices.

| Source | Relevant operation |
| --- | --- |
| `anny` at `8f35dc2`, `src/anny/models/rigged_model.py` and `src/anny/skinning/skinning.py` | Update rest vertices and joint positions together on fixed connectivity. |
| `mpfb2` at `d9648f3`, `src/mpfb/services/targetservice.py` and `humanservice.py` | Map body parameters to sparse vertex targets. |
| `makehuman` at `a8bc2d5` | Compare shoulder and forefoot motion under macrodetail changes. |
| `libigl` at `fef4d6da`, `include/igl/local_basis.cpp` | Construct a local frame from triangle edges and normals. |
| `MetaHuman-DNA-Calibration` at `8297ff1`, `ScaleCommand.cpp` and `RotateCommand.cpp` | Transform target deltas with the neutral mesh. |
| `three.js` at `7817146e9`, `src/core/BufferGeometry.js` | Accumulate area-weighted normals on indexed geometry. |

## Pending verification

The parameter suites and the [integrated performance and visual checks](performance-5159.md#skin-preparation-and-rendering) remain unverified on the combined changes. Check that restoring the master reads typed buffers without materializing numeric arrays. During a drag on the actual master, count geometry realizations, body weight transfers and face bindings. Each count must stay at zero. Compare neutral and extreme length and tissue settings, including GPU readback after edits.
