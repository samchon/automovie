# Rigging

Declare the rig's rest state, joints, weights, attachments and limits, and verify them in the poses the asset uses. Use the compiler's binding, deformation and motion operations for runtime calculations.

Read the required use, retained source and package contracts for import, model, skinning and viewing. Accept a generated rig only after its consumer passes [deformation proof](#deformation-proof).

## Rig choice

| The asset | Rig |
| --- | --- |
| Rigid parts on pivots | One node per part on its real pivot |
| A humanoid | Skin bound to the shared Human skeleton that motion drives |
| Other deforming body | Skin bound to the joints its motion drives |

Add no joint that nothing drives.

Align added detail to the accepted skeleton's rest pose and joints. Change the character's proportions only on the user's choice. Hand the changed bone lengths over under [handoff](#handoff).

## Characterization

### Fixed inputs

<!-- @reference AutoMovieExport.IShapeFrame separates edited rest geometry from pose and skinning. -->

Freeze mesh, skeleton, textures, source pose and transforms. Record units, handedness, up and forward axes, local and world transforms, rest and bind poses, hierarchy, joint IDs, pivots and attachment owners. Verify what pose the importer displays at rest.

Keep rest construction separate from deformation. Apply each pose to the accepted rest shape and rig without rewriting the rest data. Inspect the required bones and every used influence, rigid accessories included.

### Binding

<!-- @reference The [glTF skinning tutorial](https://github.com/KhronosGroup/glTF-Tutorials/blob/main/gltfTutorial/gltfTutorial_020_Skins.md) and [specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skins) distinguish the scene hierarchy, joint palette, inverse binds and current transforms. -->

Bind in rest pose with limbs apart. Map each deforming vertex to the joint palette and bind interpretation in use. Validate influence indices, admitted sums and influence counts, parent relationships and coordinate conversion through the supported APIs.

Keep unknown joints and extra influences. A deliberate reduction is a new derivative whose error is measured and rendered at the required poses.

### Attachments

<!-- @reference Humanoit 6612ede, [rigid fit](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/jewelry.js#L26-L110) and [surface pins](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/pattern-fit.js#L184-L252). -->

Fit a rigid attachment once to its carrier's measured surface at rest. Store the placement in the moving part's frame. Apply that part's transform once per pose without skinning the attachment. Check that its local vertices stay fixed. Refit when the supporting rest shape changes.

For an attachment that follows a deforming mesh, select a triangle on the intended region with a compatible surface normal. Record the mesh owner and revision, the ordered triangle and the anchor's barycentric weights. Store the offset and orientation in a frame defined by a directed edge and the face normal.

Reconstruct the weighted point and frame from the posed triangle before applying the local offset and orientation. If the triangle collapses or no longer has a verified correspondence, report the lost binding instead of snapping to another face.

## Weight sources

Join loose deforming pieces or make them rigid attachments. Use the first applicable weight source below. For crafted forms, evaluate weights on the [generating definition](crafting/construction.md#generating-definition).

### Rig carried by the source

Reuse a source rig when its joints map to the target. Request the nearest standard skeleton from a service. Check joint names, rest pose, extra joints and units.

### Transfer from a rigged body

Transfer weights from a rigged body of the same kind and pose where the nearest surface matches in position and normal. Fill the remaining weights by smoothing from the transferred vertices.

For bodies of different shapes, try [weight inpainting](https://github.com/rin-23/RobustSkinWeightsTransferCode) if nearest-surface transfer fails to preserve the required deformation.

### Automatic weights

Compute the weights from the skeleton and the surface when the surface is one closed piece. Watch for weights crossing between touching surfaces, and for failure on open or disconnected geometry.

### Learned rigging model

Use learned rigging when no existing skeleton fits. Choose a model that supports the required anatomy, such as [UniRig](https://github.com/VAST-AI-Research/UniRig), [Puppeteer](https://github.com/Seed3D/Puppeteer) or [RigAnything](https://arxiv.org/abs/2502.09615). Check licenses for code, weights and data before adopting a model.

When the model predicts joints before binding, correct the joints before adopting the skin. Hand the joint map to the motion owner under [handoff](#handoff).

## Deformation proof

### Poses to inspect

Check the rest result first, then each required control alone, then combined poses and the shot sequence, under [correction rounds](../visual-debugging/correction-rounds.md).

Choose coverage from the asset's anatomy, promised use, silhouettes, junctions and screen scale. Coverage includes shoulder and hip bends, twisting, hands and face, attachments and returns to rest.

| Seen | Common cause |
| --- | --- |
| Rest mesh displaced or scattered | Wrong bind or doubled unit or axis map |
| One limb drags another or the torso follows its arm | Crossed bind weights |
| Joint pinches when twisting or bending | Linear blending's limit |
| A piece left behind or torn off | A loose piece with no weights |

For a joint that pinches flat, add a twist joint or compare the other skinning method.

Look also for clothing or accessories passing through the body, and for normals or materials that change with the pose.

### Skinning method and variants

<!-- @reference The [Blender armature modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/armature.html) documents deformation choices and preserve-volume behavior. -->

Check the API's linear and dual-quaternion skinning support and scale limits. Where the asset needs a choice, compare them in the actual consumer.

Keep proportions and control identities stable across detail variants. Recheck weights, rig assumptions and attachments when topology or proportions change.

### Learned deformation

<!-- @reference Unreal Engine 5.8, MLDeformerGeomCacheTrainingInputAnim.h pairs animation with target deformations. -->

Consider a learned deformer only for a commissioned correction the supported rig cannot reproduce. Require paired poses and reference surfaces with verified usage rights and correspondence to the target mesh. Compare against the rig alone on withheld poses in the delivery tool. Report the residual error and the pose range tested.

### What survives export

<!-- @reference AutoMovieExport.admit and IAutoMovieExportOutcome report sampled node-origin displacement bounds without covering unobserved skin or surface offsets. -->

Prove one representative export, import and deformation path before rigging more assets the same way.

Record which authoring-tool operations produce the required deformation and which channels the exporter, ingest profile and runtime preserve. Check the ingest profile's subset of the interchange format.

Keep cubic-spline channels as splines where the ingest profile accepts them. Otherwise bake evaluated results into kept channels or a supported fixed representation, preserving the original and the conversion's identity. Include lost controls in the [export report](inspection.md#export).

Reduce baked keys only within recorded error bounds. Set a tighter displacement limit for each active contact and attachment socket from its permitted slip and clearance. Measure the accumulated error through the joint chain at the actual contact or attached point, including its offset from the joint.

Compare evaluated source and imported deformation at matched times and views. Cover required corrective or facial states, attachments and nonuniform scale where the asset uses them. Judge visible error at the promised scale and verify the retained channels.

## Handoff

Hand accepted skeleton interpretation, controls, inputs and unresolved limits to the motion owner. Repair rig defects in the rig.
