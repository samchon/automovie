# Rigging

Use the compiler's binding, deformation and motion operations for runtime calculations. Accept a rig, generated ones included, only after its consumer passes [deformation proof](#deformation-proof).

## Rig choice

Give rigid parts on pivots one node per part on its real pivot. Bind the skin of a deforming body to the joints its motion drives, on the skeleton an installed package provides for that kind of body where one exists. Add no joint that nothing drives.

Align added detail to the accepted skeleton's rest pose and joints. Change the body's proportions only on the user's choice, and pass the changed bone lengths to the motion owner.

## Characterization

### Fixed inputs

<!-- @reference AutoMovieExport.IShapeFrame separates edited rest geometry from pose and skinning. -->

Freeze mesh, skeleton, textures, source pose and transforms. Record units, handedness, up and forward axes, local and world transforms, rest and bind poses, hierarchy, joint IDs, pivots and attachment owners. Verify what pose the importer displays at rest.

Apply each pose to the accepted rest shape and rig without rewriting the rest data.

### Binding

<!-- @reference The [glTF skinning tutorial](https://github.com/KhronosGroup/glTF-Tutorials/blob/main/gltfTutorial/gltfTutorial_020_Skins.md) and [specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skins) distinguish the scene hierarchy, joint palette, inverse binds and current transforms. -->

Bind in rest pose with moving parts apart. Map each deforming vertex to the joint palette and bind interpretation in use. Validate influence indices, admitted sums and influence counts, parent relationships and coordinate conversion through the supported APIs.

Keep unknown joints and extra influences. A deliberate reduction is a new derivative whose error is measured and rendered at the required poses.

### Attachments

<!-- @reference Humanoit 6612ede, [rigid fit](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/jewelry.js#L26-L110) and [surface pins](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/pattern-fit.js#L184-L252). -->

Fit a rigid attachment once to its carrier's measured surface at rest, and store the placement in the moving part's frame. Apply that part's transform once per pose without skinning the attachment, and check that its local vertices stay fixed. Refit when the supporting rest shape changes.

For an attachment that follows a deforming mesh, select a triangle on the intended region with a compatible surface normal. Record the mesh owner and revision, the ordered triangle and the anchor's barycentric weights. Store the offset and orientation in a frame defined by a directed edge and the face normal, and reconstruct point and frame from the posed triangle before applying them. If the triangle collapses or no longer has a verified correspondence, report the lost binding instead of snapping to another face.

## Weight sources

Join loose deforming pieces or make them rigid attachments. Use the first source below that applies. For crafted forms, evaluate weights on the [generating definition](crafting/construction.md#generating-definition).

1. **A rig carried by the source**, when its joints map to the target. When a service rigs the mesh, request the target skeleton or one whose joints map to it. Check joint names, rest pose, extra joints and units.
2. **Transfer from a rigged body** of the same kind and pose, where the nearest surface matches in position and normal. Fill the remaining weights by smoothing from the transferred vertices. For bodies of different shapes, try [weight inpainting](https://github.com/rin-23/RobustSkinWeightsTransferCode) if nearest-surface transfer fails to preserve the required deformation.
3. **Automatic weights** from the skeleton and the surface, when the surface is one closed piece. Watch for weights crossing between touching surfaces.
4. **A learned rigging model**, when no existing skeleton fits. Choose one that supports the anatomy under [3D models](diffusion/models.md#rigging-models) and check the licenses of its code, weights and data. When it predicts joints before binding, correct the joints before adopting the skin, and give the joint map to the motion owner.

## Deformation proof

### Poses to inspect

Check the rest result first, then each required control alone, then combined poses and the shot sequence, under [correction rounds](../visual-debugging/correction-rounds.md). Include bending, and twisting where the joint allows it, at every joint the use moves, each region that deforms without a joint, attachments and returns to rest.

| Seen | Common cause |
| --- | --- |
| Rest mesh displaced or scattered | Wrong bind or doubled unit or axis map |
| A part moves with a joint that is not its own | Crossed bind weights |
| Joint pinches when twisting or bending | Linear blending's limit; add a twist joint or compare the other skinning method |
| A piece left behind or torn off | A loose piece with no weights |

Look also for attached or layered surfaces passing through what carries them, and for normals or materials that change with the pose.

### Skinning method and variants

<!-- @reference The [Blender armature modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/armature.html) documents deformation choices and preserve-volume behavior. -->

Where the asset needs a choice, compare linear and dual-quaternion skinning in the actual consumer, within the API's support and scale limits. Keep proportions and control identities stable across detail variants, and recheck weights, rig assumptions and attachments when topology or proportions change.

Consider a learned deformer only for a commissioned correction the supported rig cannot reproduce. Require paired poses and reference surfaces with verified usage rights and correspondence to the target mesh. Compare against the rig alone on withheld poses in the delivery tool, and report the residual error and the pose range tested.

### What survives export

<!-- @reference AutoMovieExport.admit and IAutoMovieExportOutcome report sampled node-origin displacement bounds without covering unobserved skin or surface offsets. -->

Prove one representative export, import and deformation path before rigging more assets the same way. Check which channels the exporter, the ingest profile and the runtime preserve.

Keep cubic-spline channels as splines where the ingest profile accepts them. Otherwise bake evaluated results into kept channels or a supported fixed representation, preserving the original and the conversion's identity. Include lost controls in the [export report](inspection.md#export).

Reduce baked keys only within recorded error bounds. Set a tighter displacement limit for each active contact and attachment socket from its permitted slip and clearance. Measure the accumulated error through the joint chain at the actual contact or attached point, including its offset from the joint.

Compare evaluated source and imported deformation at matched times and views, covering the corrective or facial states, attachments and nonuniform scale the asset uses.

Give the motion owner the accepted skeleton, controls, inputs and unresolved limits. Repair rig defects in the rig.
