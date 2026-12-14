# F1 construction and fixed master topology (#5146)

The [core realization](../../packages/core/src/internal/solid-construction/realizeConstruction.ts) in `7e3e40f277` separates the display mesh from the analytic surfaces used for joins and cuts. The [F1 preset](../../packages/human/src/internal/native-body/f1/HUMAN_F1_MASTER_LOD.ts) in `092446e2ff` targets 40,000 to 80,000 vertices. Its estimate of 55,000 to 65,000 total skinned vertices needs a count by owner before it can guide memory estimates.

## Why change the display grid?

A looser chord removes some bisection points. The original layers and relief phases still impose a dense starting grid. Collapsing edges after realization would still pay for full tessellation and fairing. It could also change the vertex correspondence used by the rig and parameter edits.

Core completes the analytic operator walk before resampling faces when skin output is enabled. Shared boundary cycles retain their vertices. Check the triangulation at those boundaries for watertight joins and verify that each retained vertex keeps its owner, station and phase. The display mesh must keep the same topology across Mode A edits.

| Control | Effect on construction |
| --- | --- |
| [Per-face chords](../../packages/human/src/internal/native-body/f1/HUMAN_F1_CHORD_TABLE.ts) | View bisection, profile realization and trim tolerance use a face override or the global chord with the construction scale. F1 uses 4 mm for trunk, 3 mm for limbs and hands, 1.5 mm for breast and ear, 1 mm for nose, nostril, eye pocket and mouth sac, and 0.5 mm for digits. Operator bands take row and column counts. |
| [Phase sampling](../../packages/core/src/internal/solid-construction/resampleConstructionFacePhases.ts) | Admit counts divisible by four from 12 through 16,384. Weighted periodic sampling handles each half separately to retain the zero and half-period meridians. Symmetric weights mirror phases exactly. Check consecutive gaps against the half-period limit. |
| [Station thinning](../../packages/core/src/internal/solid-construction/thinConstructionFaceStations.ts) | Probe up to 16 phases and keep both endpoints. Overlapping windows apply the strictest chord and step limits. A narrow feature between probes still needs inspection. |
| [Regional presets](../../packages/human/src/internal/native-body/master-lod/buildHumanMasterLodGrid.ts) | Apply each region to both the original owner and its mirror. Keep separate settings for arm and digit roots, eyelids, lips, crowns, gums and tongue. |

## Features to inspect

- Preserve 192 nose columns for the 0.01 mm nostril crossing tolerance and 64 shoulder columns for the 4 mm breast fairing radius.
- Check the 96 × 12 eyelid band against the 0.05 mm posterior clearance and blink seal. Check lip closure and commissure symmetry with 64 mouth columns, six collar rings and a 1.5 mm vestibule step.
- Inspect facial relief on the 96-phase trunk. The front third has 2.5 times the sampling weight. The face, lip and eye windows cover 690–835 mm, 722–758 mm and 784–830 mm respectively.
- Keep 64 crown samples for occlusion hulls when inspecting the separate display grids for crowns, gums and tongue.
- Keep `twin()` and `leaf()` for approximate mirrored families, including fingers and toes. The earlier reflection work in `0caa0edd79` exposed sensitivity to phase integration, taper summation and angle rounding. A change to exact reflection could alter the reference geometry.

The adaptive spacing from `995d010789` reuses even ring samples and edge lengths in `b2c78d146a`. Compare samples at each doubling from 64 to 1,024 phases. Core emits triangle indices directly in `7e3e40f277`. The numeric probes from `e1690c262c` still expose a string-keyed incidence ledger. Retain the realization digest checks from `790ab0307c` when comparing these changes.

## Source comparisons

Paths are relative to `D:/github/contributions`.

| Revision and file | Design consequence |
| --- | --- |
| libigl `fef4d6da6a19`, `libigl/include/igl/decimate.h` | Greedy edge collapse needs an existing mesh. Reducing the initial display grid can also reduce construction work. |
| MetaHuman DNA `8297ff1bd6f1`, `MetaHuman-DNA-Calibration/dnacalib/DNACalib/src/dna/LODMapping.cpp` | Keep semantic rig ownership separate from display density. |
| MPFB2 `d9648f3257a0`, `mpfb2/src/mpfb/data/mesh_metadata/hm08_config.json` | HM08 supplies a reference for regional vertex allocation. F1 closeup quality needs its own comparison. |
| Anny `8f35dc2df1c4`, `anny/src/anny/face_segmentation.py` | Preserve face regions and vertex correspondence across parameter updates. |

## Integrated verification

The [archive and capture paths](human-archive.md) use the master preset through `4c17cfa08c`. Compare the browser fallback and CLI child on the same serialized profile. Report realized counts by owner and separate cold construction, realization and piece preparation time.

The phase, station, construction chord, master grid, mouth and conic sampling tests remain unexecuted for this batch. Check them together with the [campaign limits and four standalone F1 comparisons](performance-5159.md#skin-preparation-and-rendering). If a count or silhouette misses its target, inspect the regional sampling and seam diagnostics before tuning the preset. Keep every contact, geometry and visual threshold.
