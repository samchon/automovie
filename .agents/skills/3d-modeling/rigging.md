# Rigging

Define the rig's rest state, joints, weights, attachments and limits, and verify them in the poses the asset uses. Motion owns time-dependent behavior.

Read the required use, retained source and package contracts for import, model, skinning and viewing. Accept a generated rig only after its consumer deforms it correctly.

## Rig choice

| The asset | Rig |
| --- | --- |
| Rigid parts on pivots | One node per part on its real pivot |
| A humanoid | Skin bound to the installed motions' humanoid joints |
| Other deforming body | Skin bound to the joints its motion drives |

Add no joint that nothing drives.

Align added detail to the accepted skeleton's rest pose and joints. Change established proportions within the recorded authority, then retarget.

## Characterization

### Fixed inputs

Freeze mesh, skeleton, textures, source pose and transforms. Record units, handedness, up and forward axes, local and world transforms, rest and bind poses, hierarchy, joint IDs, pivots and attachment owners. Verify what pose the importer displays at rest.

Inspect the required bones and every used influence, rigid accessories included.

### Binding

<!-- @reference The [glTF skinning tutorial](https://github.com/KhronosGroup/glTF-Tutorials/blob/main/gltfTutorial/gltfTutorial_020_Skins.md) and [specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skins) distinguish the scene hierarchy, joint palette, inverse binds and current transforms. -->

Map each deforming vertex to the joint palette and bind interpretation in use. Validate influence indices, finite weights, admitted sums and influence counts, parent relationships and coordinate conversion through the supported APIs.

Give a rigid prop a transform or attachment, not a skin. Fit worn and ridden equipment to its wearer's own measured body, never at one offset copied across bodies. Examples are a sheath standing off the pelvis, a shoe along the foot's axis or a saddle on the barrel's section.

Keep unknown joints and extra influences. A deliberate reduction is a new derivative whose error is measured and rendered at the required poses.

## Weight sources

Bind the accepted mesh in rest pose. Use a weight source that fits its skeleton and intended deformation. For crafted forms, evaluate weights on the [generating definition](crafting/construction.md#generating-definition).

Prove one representative export, import and deformation path before rigging more assets the same way.

### Rig carried by the source

Reuse a source rig when its joints map to the target. Request the nearest standard skeleton from a service. Check joint names, rest pose, extra joints and units.

### Transfer from a rigged body

Transfer weights from a rigged body of the same kind and pose where the nearest surface matches in position and normal. Fill the remaining weights by smoothing from the transferred vertices.

For bodies of different shapes, try [weight inpainting](https://github.com/rin-23/RobustSkinWeightsTransferCode) if nearest-surface transfer fails to preserve the required deformation.

### Automatic weights

Compute the weights from the skeleton and the surface when the surface is one closed piece. Watch for weights crossing between touching surfaces, and for failure on open or disconnected geometry.

### Learned rigging model

Use learned rigging to infer joints or weights when source rigs and transfer cannot meet the requirement. Choose a model that supports the anatomy, such as [UniRig](https://github.com/VAST-AI-Research/UniRig), [Puppeteer](https://github.com/Seed3D/Puppeteer) or [RigAnything](https://arxiv.org/abs/2502.09615). Check licenses for code, weights and data before adopting a model.

When the model predicts joints before binding, correct the joints before adopting the skin. Map the joints and retarget the motion.

## Deformation proof

### Poses to inspect

Check the rest result first, then each required control alone, then combined poses and the shot sequence, in the rounds [correction rounds](../visual-debugging/correction-rounds.md) set.

Choose coverage from the asset's anatomy, promised use, silhouettes, junctions and screen scale. For a humanoid, choose relevant shoulder and hip bends, torsion, hands, face, attachments and returns to rest.

| Seen | Common cause |
| --- | --- |
| Rest mesh displaced or scattered | Wrong bind or doubled unit or axis map |
| One limb drags another or the torso follows its arm | Crossed bind weights |
| Joint pinches when twisting or bending | Linear blending's limit |
| A piece left behind or torn off | A loose piece with no weights |

Bind a loose deforming piece across its joints or attach a rigid piece to its owner. For a pinched joint, compare compatible skinning methods or test a twist joint.

Look also for clothing or accessories passing through the body, and for normals or materials that change with the pose.

### Skinning method and variants

<!-- @reference The [Blender armature modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/armature.html) documents deformation choices and preserve-volume behavior. -->

Check the API's linear and dual-quaternion skinning support and scale limits. Where the asset needs a choice, compare them in the actual consumer.

Keep proportions and control identities stable across detail variants. Recheck weights, rig assumptions and attachments when topology or proportions change.

### What survives export

Record which DCC operations produce the required deformation and which channels the exporter, ingest profile and runtime preserve. Check the ingest profile's subset of the interchange format.

Keep cubic-spline channels as splines where the ingest profile accepts them. Otherwise bake evaluated results into kept channels or a supported fixed representation, preserving the original and the conversion's identity. Reduce baked keys only within a stated error bound, and record the bound with the conversion. Report required behavior the path cannot carry instead of exporting only the rest mesh.

Compare evaluated source and imported deformation at matched times and views. Cover required corrective or facial states, attachments and nonuniform scale where the asset uses them. Judge visible error at the promised scale and verify the retained channels.

## Handoff

Hand accepted skeleton interpretation, controls, inputs and unresolved limits to the motion owner. Repair rig defects in the rig.
