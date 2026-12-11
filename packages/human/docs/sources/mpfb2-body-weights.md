# MPFB2 body weights

## Source and conversion

MakeHuman Community, [MPFB2 revision d9648f3](https://github.com/makehumancommunity/mpfb2/tree/d9648f3257a0b9712281d466245f30d656250154/src/mpfb/data), [CC0 assets under section C](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.md). The converter verifies each SHA-256 before reading the CC0 data. The OBJ header identifies its September 2020 CC0 release and the weight file declares CC0.

| Input under src/mpfb/data | SHA-256 |
| --- | --- |
| 3dobjs/base.obj | 8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c |
| rigs/standard/rig.default.json | 8b949de35c2dd70dbb5094e57a8586c3b9a9f650775a293212581a8f67be6797 |
| rigs/standard/weights.default.json | 154b866774a8c2b055a8e86419f22a87b76c60440fdcb70bcb78345f00924e89 |

From packages/human run `node src/executable/convertHumanBodyWeights.ts`. The [generated template](../../src/internal/body-weights/HUMAN_BODY_WEIGHTS_HM08.ts) uses 672,087 bytes for the module with 13,380 body vertices, 26,756 triangles, 24,790 sparse weights and the registered anchors. The converter triangulates the OBJ body group's quads on their first diagonal. It converts OBJ decimetres to Human metres by (z, y, −x) / 10 and Blender joint positions in metres by (−y, z, −x).

## Joint correspondence

The body template uses the anatomical joints shared by the HM08 base and the Human skeleton. The three spinal anchors after the pelvis follow stations 0.15, 0.41 and 0.68 of the pelvis-to-neck height. In the pinned rig those joint heads are spine04, spine02 and spine01. For example, spine02's height relative to the pelvis and neck is (0.277 − 0.056) / (0.596 − 0.056) = 0.409. Spine03 lies along the Human spine segment. The clavicle and shoulder01 share the shoulder. The two segments of each arm, forearm, thigh and shin reunite before the helper laws split them. Each foot's five proximal toe heads define the common toe anchor. Finger joints map by digit and phalanx. Metacarpals other than the thumb map to the hand. The face retains its independent landmark transfer.

## Registration and interpolation

The [3D thin-plate spline](../../src/internal/thin-plate-spline/prepareHumanThinPlateSpline.ts) maps each source joint head to the Human's resolved rest joint. The closest point on the warped triangulation supplies barycentric coefficients to interpolate the sparse rows before normalization. A template bound to itself preserves the original packed values including their rounding error.

[Abdrashitov et al. 2023](abdrashitov-2023-skin-weight-transfer.md), sections 3.1 to 3.3, give the trust mask and inpainting solve. For positive stiffness K and mixed Voronoi mass M, the quadratic matrix is K + K M⁻¹ K. Each unknown row couples only to the two-ring neighbourhood. Each joint with a nonzero boundary contribution supplies one linear term to the engine's sparse quadratic solver. Negative influences are removed before keeping and normalizing the largest four. [Meyer et al. 2003](https://cs-people.bu.edu/edchien/gpcourse24/papers/meyer-2003.pdf), sections 3.3 and 3.4, give the mixed area for acute and obtuse triangles.
