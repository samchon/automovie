# SOMA-X body weights, twist helpers and correctives

## Source and licence

NVIDIA, [SOMA-X revision 01ab5b5](https://github.com/NVlabs/SOMA-X/tree/01ab5b5c0876058bd27d34b1607d74b2e55e0cf4), Apache-2.0. The [notice](../../NOTICE) carries its attribution.

| What | Source | Ours |
| --- | --- | --- |
| Template mesh, joints and skin weights | `assets/SOMA_template_rig.usda`, SHA-256 a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856 | [HUMAN_BODY_WEIGHTS_SOMA](../../src/internal/body-weights/HUMAN_BODY_WEIGHTS_SOMA.ts) |
| Segments, twist fractions and parents | `assets/SOMA_procedural_transforms.json` | [HUMAN_TWIST_SEGMENTS](../../src/internal/body-rig/HUMAN_TWIST_SEGMENTS.ts) |
| Rest frames of the twist joints | `soma/procedural_transforms.py`, `_bind_alignment_quaternions` | [deriveHumanBodyRig](../../src/internal/body-rig/deriveHumanBodyRig.ts) |
| Twist of each joint under a pose | `soma/procedural_transforms.py`, `_aligned_virtual_quaternions` and `_aligned_twist_channels_from_world`; `soma/geometry/transforms.py`, `quaternion_twist_angle_xyzw` | Core's segment twists |
| Pose corrective network | `assets/correctives_model.pt`, SHA-256 95d61f4b35cfc287b2288c67349aa2128b710680e8fea333b04c42c95b98af31 | [HUMAN_BODY_CORRECTIVES_SOMA](../../src/internal/body-correctives/HUMAN_BODY_CORRECTIVES_SOMA.ts) |
| Its evaluation | `soma/correctives_model.py`, `CorrectivesMLP.forward` | Geometry's [prepareSkinCorrectives](../../../geometry/src/internal/skinning/prepareSkinCorrectives.ts) |

From packages/human run `pnpm exec ttsx --no-plugins --noCheck src/executable/convertHumanSomaWeights.ts --write`, and `convertHumanSomaCorrectives.ts` likewise. Each converter checks the SHA-256. The weight converter maps SOMA-X's joints to ours and turns its centimetres (+X left, +Y up, +Z forward) into Human metres by (z, y, −x) / 100. The template has 18,056 vertices, 36,108 triangles and 35,940 weights.

## Twist

Each upper arm, forearm, thigh and shin has four joints at 0.05, 1/3, 2/3 and 0.95 of its length, and those joints carry the segment's whole skin weight. A forearm or shin joint takes its fraction of the twist of the segment's far end. An upper arm or thigh joint gives back the rest of the twist its bone brings, `inherited (f − 1) + local f`.

The fractions, the rest frames and the formula are the source's. Where the forearm's twist is read is not. SOMA-X's forearm joint holds no pronation, which its hand brings, and its upper arm takes up the forearm's twist. A Human's forearm bone turns with the pronation. So `carriesEnd` takes the bone's own twist off first and counts it with the hand's, and the upper arm reads no twist from the elbow. This split is our own adaptation. It gives the formula the input that SOMA-X's skeleton would, but no open rig that does the same has been found:

| Rig | Where its pronation turns |
| --- | --- |
| SOMA-X, UMA's `TwistBoneAnimator` | the hand, whose twist drives the forearm's joints |
| MHR | a wrist twist joint between the forearm and the wrist |
| SKEL, OpenSim and MyoSuite | a radius joint after the ulna |
| [VRM twist sample](https://github.com/vrm-c/vrm-specification/tree/94e82dd346fa6cf0337c4421728640e5252dd38e/samples/VRM1_Constraint_Twist_Sample) | the hand, half of whose roll turns the forearm's roll bone |

The twist itself is the roll that [three-vrm 52e0060](https://github.com/pixiv/three-vrm/blob/52e006029a3180f004a3fcbcdbfe2cb8ee193d89/packages/three-vrm-node-constraint/src/VRMRollConstraint.ts) (MIT) takes in `VRMRollConstraint.update`: the bone's turn less the shortest arc of its axis.

## Correctives

Linear blending loses volume at a strongly bent joint. SOMA-X restores it with a network that moves the rest vertices before they are blended. The network reads each joint's rotation from its parent less the bind pose's, as six numbers, and ends in rectified units. Of its 1,872 units, 816 move vertices. The table holds those units with the masks multiplied into the weights, and the displacements in half precision.

- **Reach.** Each skin vertex takes the displacement of its closest point on the registered template, as `soma/geometry/barycentric_interp.py` carries one surface onto another.
- **Joints.** [fitHumanTemplateJoints](../../src/internal/body-correctives/fitHumanTemplateJoints.ts) follows `soma/geometry/skeleton_transfer.py`, `SkeletonTransfer.fit_joint_rotations`, to find the template's joint rotations at the Human's rest. The forearm's own twist is taken off first, as [above](#twist).
- **Rest.** A Human is measured in its own rest pose, which is not the template's bind pose. The displacements are read against those at rest, so the rest keeps its measured surface. TailorNet 09e2830 solves rest offsets under its model's pose displacements for the same reason (`utils/geometry.py`, `unpose_garment`).
- **Size.** `SOMALayer.pose` gives every identity the same displacements. Its `global_scale` is a factor the caller chooses and is never measured from a body, so a Human of any build takes the displacements unscaled.
- **Sides.** The two sides of the network were learned apart. A mirrored pose does not give an exactly mirrored skin, as in the source.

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

The ears, nose, lids, eye sockets and mouth lining have no counterpart in the template. They stay on the head, and the lining below the bite plane on the jaw.

## Registration and interpolation

The [3D thin-plate spline](../../src/internal/thin-plate-spline/prepareHumanThinPlateSpline.ts) maps each template joint to the Human's rest joint. The transfer from the registered template is that of [Abdrashitov et al. 2023](abdrashitov-2023-skin-weight-transfer.md) and their code, with its three steps.

1. [Match](../../src/internal/body-weights/prepareHumanBodyWeightSlotQuery.ts). The closest point of the template interpolates the weights and the normals of its triangle's three corners by barycentric coordinates. The match holds within 0.05 of the skin's bounding-box diagonal and within 35 degrees of the skin's normal.
2. [Inpaint](../../src/internal/body-weights/inpaintHumanBodyWeights.ts). The rows without a match minimize the Dirichlet and Laplacian energies with every other row fixed. For the stiffness K, twice the cotangent Laplacian, and the mixed Voronoi mass M, the quadratic matrix is K + K M⁻¹ K. The engine factors it once in physical units and solves one right-hand side per joint. [Meyer et al. 2003](https://cs-people.bu.edu/edchien/gpcourse24/papers/meyer-2003.pdf), sections 3.3 and 3.4, give the mixed area.
3. [Smooth](../../src/internal/body-weights/smoothHumanBodyWeights.ts). Ten passes move each row within the match distance of an unmatched vertex a fifth of the way to its neighbours' mean. The passes work in place and in vertex order, as the source's do, so the two sides of a symmetric body can differ by about 0.001.

Two points are ours. The template is read on its right half and reflected for the left, and the head's anchored rows above take part as fixed rows.

The closest triangle changes abruptly where two sheets lie equally near, as between adjacent fingers. There a weight can change faster along the skin than it does in the template. The source has no rule for this, and none is added.

[Project the weights onto the simplex](sparsemax.md) once, when packing each row into eight influences. The last influence kept tends to zero before it exchanges rank with the next.
