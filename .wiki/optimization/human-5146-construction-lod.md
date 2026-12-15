# F1 construction and fixed master topology (#5146)

The [core realization](../../packages/core/src/internal/solid-construction/realizeConstruction.ts) in `7e3e40f277` separates the display mesh from the analytic surfaces used for joins and cuts. The [F1 preset](../../packages/human/src/internal/native-body/f1/HUMAN_F1_MASTER_LOD.ts) in `092446e2ff` targets 40,000 to 80,000 vertices. Its estimate of 55,000 to 65,000 total skinned vertices still needs an executed count by owner.

## Why change the display grid?

A looser chord removes some bisection points. The original layers and relief phases still impose a dense starting grid. Collapsing edges after realization would still pay for full tessellation and fairing. It could also change the vertex correspondence used by the rig and parameter edits.

Core completes the analytic operator walk before resampling faces when skin output is enabled. Shared boundary cycles retain their vertices. Check the triangulation at those boundaries for watertight joins and verify that each retained vertex keeps its owner, station and phase. The display mesh must keep the same topology across Mode A edits.

| Control | Effect on construction |
| --- | --- |
| [Per-face chords](../../packages/human/src/internal/native-body/f1/HUMAN_F1_CHORD_TABLE.ts) | View bisection, profile realization and trim tolerance use a face override or the global chord with the construction scale. F1 uses 4 mm for trunk, 3 mm for limbs and hands, 1.5 mm for breast and auricle, 1 mm for nose, nostril, eye pocket and mouth sac, and 0.5 mm for digits. Operator bands take row and column counts. |
| [Phase sampling](../../packages/core/src/internal/solid-construction/resampleConstructionFacePhases.ts) | Admit counts divisible by four from 12 through 16,384. Weighted periodic sampling handles each half separately to retain the zero and half-period meridians. Symmetric weights mirror phases exactly. Check consecutive gaps against the half-period limit. |
| [Station thinning](../../packages/core/src/internal/solid-construction/thinConstructionFaceStations.ts) | Probe up to 16 phases and keep both endpoints. Overlapping windows apply the strictest chord and step limits. A narrow feature between probes still needs inspection. |
| [Regional presets](../../packages/human/src/internal/native-body/master-lod/buildHumanMasterLodGrid.ts) | Apply each region to both the original owner and its mirror, keying `auricle` and `auricle.mirror` to match the auricle family name. Keep separate settings for arm and digit roots, eyelids, lips, crowns, gums and tongue. |

## Port loop source sampling and auricle keys

CI run `49431912445` job `152158949402` on `70e51b568f` failed at admission because `auricular.auricle` passed 192 radial shares against 48 master LOD columns, masking the same 192 vs 64 mismatch on `mammary.breast`. Both `HUMAN_F1_CHORD_TABLE` and `buildHumanMasterLodGrid` also keyed `ear` instead of `auricle`, which would have bypassed auricle chord and display-grid thinning.

[IAutoMovieConstructionPortLoop](../../packages/interface/src/construction/IAutoMovieConstructionPortLoop.ts) now accepts an explicit `shapeSampling: "columns" | "source"` mode. The default `"columns"` mode keeps strict length matching (`shape.length === count`) across port admission, shared-loop joins, and direct curve evaluation. Explicit `"source"` mode admits at least three positive shares (`shape.length >= 3`), checks positivity across the periodic cubic spline (`share.bounds[0] > 0`), reads exact source knots whenever `(k * shape.length) % count === 0`, and evaluates the original periodic cubic and its derivatives at non-divisor clocks without refitting or altering `placed.roots`.

Alternative human-side downsampling of `loop.shape` was rejected because refitting a 48- or 64-knot periodic spline drops sub-column boundary fidelity, risks cubic overshoot below zero on sharp contours, and leaves `loop.shape` inconsistently coupled compared with `rails` and `bend`.

[AutoMovieHumanF1.constructionFrom](../../packages/human/src/generation/AutoMovieHumanF1.ts) sets `shapeSampling: "source"` on `auricular.*`, `mammary.*`, and `nostril.*` only when `loop.shape.length !== count`, leaving full-resolution loop objects untouched. Fixing `ear` to `auricle` in [HUMAN_F1_CHORD_TABLE](../../packages/human/src/internal/native-body/f1/HUMAN_F1_CHORD_TABLE.ts) and [buildHumanMasterLodGrid](../../packages/human/src/internal/native-body/master-lod/buildHumanMasterLodGrid.ts) updates `spec.chords` and `spec.grid`, automatically invalidating stale F1 archives through `digestHumanSkinSpec` without changing `PREPARED_SKIN_VERSION`.

## Equivalent construction reductions

CI job `152158949402` logged 23.3 to 24.5 s between construction entry and realization entry on Linux before admission failed, leaving almost no headroom inside the 25 s cold budget. Four bit-identical reductions eliminate wasted construction work while keeping full-resolution builds and `twin()` + `leaf()` for APPROX mirrored families untouched:

- Skip unused `humanConicLoftSampled` phase-turn scans on periodic faces whose display phases are replaced by `spec.grid` (`overriddenPhaseFaces` passed from [constructHumanSkinArchiveInputs](../../packages/human/src/executable/constructHumanSkinArchiveInputs.ts) into `constructionFrom`, covering all 28 turn-bearing F1 faces including `auricle` and `auricle.mirror`). Band-less `continue` nodes read `hostChain.samples` directly and remain excluded from phase-override skipping; F1's only `continue` nodes (`wrist.arm` and mirror) always supply a `band`.
- Strip `turn` inside [AutoMovieHumanRootMerge.ts](../../packages/human/src/generation/AutoMovieHumanRootMerge.ts) `caster()` and forward a shared parent `IHumanConicLoftResolver`, because `caster()` samples uniform `REGISTER_PHASES = 240` via `AutoMovieCoreLoftPoint.sampler` and discards `chain.phases`.
- Memoize `AutoMovieHumanRootMerge.register` in a call-scoped map inside `constructionFrom` so `finger.thumb` and `toe.little` run `caster()` once across `side = 1` and `side = -1` while reusing the warm `hand` and `leg` section resolvers.
- Loft the finalized `trunk` once inside `constructionFrom` and share its immutable `hostSurface` across [cutHumanMouth](../../packages/human/src/internal/head/mouth-construction/cutHumanMouth.ts) and [cutHumanEyeOrbit](../../packages/human/src/internal/head/eye-construction/cutHumanEyeOrbit.ts) / [attachHumanEyelidPort](../../packages/human/src/internal/head/eyelid-port/attachHumanEyelidPort.ts) (guarded by `hostSurface.name === trunk.name`), while passing call-scoped `lofts` keyed by exact `IAutoMovieViewPart` object identity into [realizeConstruction](../../packages/core/src/internal/solid-construction/realizeConstruction.ts) so `trunk`, `mouth.sac`, `eye.pocket`, `eye.pocket.mirror`, and unchanged relief probes skip duplicate `AutoMovieCoreViewLoft.create` calls.

## Features to inspect

- Preserve 192 nose columns for the 0.01 mm nostril crossing tolerance and 64 shoulder columns for the 4 mm breast fairing radius.
- Check the 96 x 12 eyelid band against the 0.05 mm posterior clearance and blink seal. Check lip closure and commissure symmetry with 64 mouth columns, six collar rings and a 1.5 mm vestibule step.
- Inspect facial relief on the 96-phase trunk. The front third has 2.5 times the sampling weight. The face, lip and eye windows cover 690-835 mm, 722-758 mm and 784-830 mm respectively.
- Keep 64 crown samples for occlusion hulls when inspecting the separate display grids for crowns, gums and tongue.
- Keep `twin()` and `leaf()` for approximate mirrored families, including fingers and toes. The earlier reflection work in `0caa0edd79` exposed sensitivity to phase integration, taper summation and angle rounding.

The adaptive spacing from `995d010789` reuses even ring samples and edge lengths in `b2c78d146a`. Core emits triangle indices directly in `7e3e40f277`. The numeric probes from `e1690c262c` still expose a string-keyed incidence ledger. Retain the realization digest checks from `790ab0307c` when comparing these changes.

## Source comparisons

Paths are relative to `D:/github/contributions`.

| Revision and file | Design consequence |
| --- | --- |
| libigl `fef4d6da6a19`, `libigl/include/igl/decimate.h`, `tests/include/igl/ray_mesh_intersect.cpp` | Greedy edge collapse needs an existing mesh, so reducing the initial display grid cuts construction work. Exact brute-force vs accelerated ray-mesh parity tests model `AutoMovieHumanRootMerge.register` equivalence guards. |
| MetaHuman DNA `8297ff1bd6f1`, `MetaHuman-DNA-Calibration/dnacalib/DNACalib/src/dna/LODMapping.cpp` | Keep semantic rig ownership and source boundary controls separate from per-LOD tessellation density. |
| MPFB2 `d9648f3257a0`, `mpfb2/src/mpfb/data/mesh_metadata/hm08_config.json` | HM08 supplies a reference for regional vertex allocation. F1 closeup quality needs its own comparison. |
| Anny `8f35dc2df1c4`, `anny/src/anny/face_segmentation.py` | Preserve face regions and vertex correspondence across parameter updates. |
| SciPy `e29dcb65a204`, `scipy/interpolate/_cubic.py` | Evaluate a periodic spline as one continuous function over its native knot vector at arbitrary query counts without mutating or refitting knots. |
| Blender `93044e114a5b`, `source/blender/geometry/GEO_resample_curves.hh`, `source/blender/blenlib/BLI_shared_cache.hh`, `source/blender/blenkernel/intern/curves_geometry.cc` | Sample cyclic curves at target counts from the continuous source curve, and share demand-driven immutable evaluations across readers without computing unused discretizations. |
| three.js `7817146e973c`, `src/extras/core/Curve.js` | Tie cache validity explicitly to source object identity and call scope so replaced sources miss automatically. |

## Verification gaps

Every edit in this batch was checked against `type.watch.log` only; no unit tests, CI runs, runtime profiles, or visual captures were executed during implementation per `workflow.md`. The following checks remain unexecuted until batch verification:

- Core unit suites: `chartConstructionPortCurve.test.ts`, `constructionPortRealize.test.ts`, `realizeConstructionIdentity.test.ts`, `realizeConstructionChords.test.ts`, `resampleConstructionFacePhases.test.ts`, `thinConstructionFaceStations.test.ts`.
- Human unit suites: `buildHumanMasterLodGrid.test.ts`, `humanConicLoftSampled.test.ts`, `AutoMovieHumanRootMerge.test.ts`, `cutHumanMouth.test.ts`, `attachHumanEyelidPort.test.ts`, `encodeHumanSkin.test.ts`, `digestHumanSkinSpec.test.ts`.
- End-to-end F1 preparation on CI (`verifyHumanPreparation.mts`, successor to run `49431912445` job `152158949402`): realized vertex counts per owner (40,000 to 80,000 target), cold construction/realization/preparation split (`<= 25 s`), warm load (`<= 2.0 s`), archive size (`<= 15 MiB`), 0/1/4-worker byte parity, and standalone 960x960 visual comparisons (`f1@body-closeups`, `f1@combined-matrix`, `f1@expression-matrix`, `f1@mouth-matrix`).
