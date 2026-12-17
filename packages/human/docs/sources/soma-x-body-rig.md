# SOMA-X body weights and twist helpers

## Source and licence

NVIDIA, [SOMA-X revision 01ab5b5](https://github.com/NVlabs/SOMA-X/tree/01ab5b5c0876058bd27d34b1607d74b2e55e0cf4), Apache-2.0. The [notice](../../NOTICE) carries its attribution.

| What | Source | Ours |
| --- | --- | --- |
| Template mesh, joints and skin weights | `assets/SOMA_template_rig.usda`, SHA-256 a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856 | [HUMAN_BODY_WEIGHTS_SOMA](../../src/internal/body-weights/HUMAN_BODY_WEIGHTS_SOMA.ts) |
| Segments, twist fractions and parents | `assets/SOMA_procedural_transforms.json` | [HUMAN_TWIST_SEGMENTS](../../src/internal/body-rig/HUMAN_TWIST_SEGMENTS.ts) |
| Rest frames of the twist joints | `soma/procedural_transforms.py`, `_bind_alignment_quaternions` | [deriveHumanBodyRig](../../src/internal/body-rig/deriveHumanBodyRig.ts) |
| Twist of each joint under a pose | `soma/procedural_transforms.py`, `_aligned_virtual_quaternions` and `_aligned_twist_channels_from_world`; `soma/geometry/transforms.py`, `quaternion_twist_angle_xyzw` | Core's segment twists |

From packages/human run `node src/executable/convertHumanSomaWeights.ts --write`. The converter checks the SHA-256, maps SOMA-X's joints to ours and turns its centimetres (+X left, +Y up, +Z forward) into Human metres by (z, y, −x) / 100. The template has 18,056 vertices, 36,108 triangles and 35,940 weights.

## Twist

Each upper arm, forearm, thigh and shin has four joints at 0.05, 1/3, 2/3 and 0.95 of its length, and those joints carry the segment's whole skin weight. A forearm or shin joint takes its fraction of the twist of the segment's far end. An upper arm or thigh joint gives back the rest of the twist its bone brings, `inherited (f − 1) + local f`.

Two inputs follow where a Human's joints turn. The lower arm bone already carries the pronation that SOMA-X gives to the hand, so that twist enters the forearm's formula from the bone itself. The elbow has no twist, so the upper arm reads none from it. The fractions and the formula are the source's.

The published model also runs without its pose-dependent corrective network, and this rig follows that mode. Linear blending then keeps its known loss of volume at strongly bent joints.

## Joint correspondence

| SOMA-X | Human |
| --- | --- |
| Root, Hips | hips |
| Spine1, Spine2, Chest | spine, chest, upperChest |
| Neck1, Neck2 | neck |
| Head, HeadEnd, Jaw, eyes | head |
| Shoulder, Arm, ForeArm, Hand | Shoulder, UpperArm, LowerArm, Hand |
| Leg, Shin, Foot, ToeBase, ToeEnd | UpperLeg, LowerLeg, Foot, Toes, Toes |
| First joint of each finger other than the thumb | Hand |
| Remaining finger joints | the phalanx of the same order |

The face keeps its own landmark transfer.

## Registration and interpolation

The [3D thin-plate spline](../../src/internal/thin-plate-spline/prepareHumanThinPlateSpline.ts) maps each template joint to the Human's rest joint. The closest point on the warped triangulation supplies distance and normal agreement. Two nearby sheets can both pass those checks. Choosing only the winning triangle's weights caused jumps between the trunk and arm and between adjacent fingers.

The [body sampler](../../src/internal/body-weights/prepareHumanBodyWeightSamples.ts) uses Wendland's (1995) compact $C^2$ positive-definite radial kernel $\psi_{3,1}(t) = (1 - t)_+^4(4t + 1)$ (Theorem 2.1, *Adv. Comput. Math.* 4, 389–396) over the 32 nearest registered vertices, with the 33rd distance supplying a continuous support radius $R$. Unlike modified Shepard's $1/d^2$ weights, Wendland $C^2$ has finite value at every donor and avoids flat donor-ring plateaus and steep inter-ring cliffs while staying nonnegative and $C^2$ smooth to zero at $d = R$. A point within the 1 nm coincidence tolerance receives the donor's original packed row. Across equally close sheets the interpolant changes continuously even when the nearest triangle changes.

The nearest surface can satisfy the trust test while the interpolation neighbourhood spans the opposite side of a fold. Apply the trimmed quadratic of [Sun et al. (2007), equation 8](https://langbein.org/wp-content/uploads/2009/06/sun2007.pdf#page=3) with threshold zero. Multiply each spatial coefficient by the squared positive dot product of its registered area-weighted normal with the destination normal. Normalize the products together. The kernel and its first derivative vanish where the donor turns away. Sun et al. filter face normals. Applying their weight function to skin influences is an estimate, tested on one registered body and synthetic sheets.

Within the one-nanometre coincidence tolerance, only coincident donors contribute. They have equal spatial factors, as do donors all tied at the support radius. Both cases keep the directional factors. No directional support leaves the row for inpainting.

The destination's facial joints and fully head-bound rows keep their independent binding. At a matched neck row, let h be the destination head share. Remove the source head share, normalize the remaining body weights to 1 − h and restore h before projection. A vanishing head share then converges to the body result. A source with no remaining body support joins the untrusted set.

[Abdrashitov et al. 2023](abdrashitov-2023-skin-weight-transfer.md), sections 3.1 to 3.3, give the trust mask and inpainting solve. For positive stiffness K and mixed Voronoi mass M, the quadratic matrix is K + K M⁻¹ K. The engine factors the matrix in physical units once and solves a separate right-hand side for each joint with nonzero boundary weight. [Meyer et al. 2003](https://cs-people.bu.edu/edchien/gpcourse24/papers/meyer-2003.pdf), sections 3.3 and 3.4, give the mixed area for acute and obtuse triangles.

SciPy 1.16.2 illustrates the [longest-axis median split](https://github.com/scipy/scipy/blob/v1.16.2/scipy/spatial/ckdtree/src/build.cxx#L50-L122) and [near and far branch search](https://github.com/scipy/scipy/blob/v1.16.2/scipy/spatial/ckdtree/src/query.cxx#L320-L440) of the sampler's tree.

[Project the weights onto the simplex](sparsemax.md) once, when packing each row into eight influences. The last influence kept tends to zero before it exchanges rank with the next.
