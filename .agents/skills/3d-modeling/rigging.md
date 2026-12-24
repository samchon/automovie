# Rigging

Declare the rig's rest state, joints, weights, attachments and limits. Leave binding, deformation and motion to the compiler's operations.

## Rig choice

Give rigid parts one node each on their real pivots. Bind a deforming body to the skeleton an installed package provides for that kind of body, where one exists. Add no joint that nothing drives.

Change the body's proportions only on the user's choice.

## Characterization

### Binding

Freeze mesh, skeleton, textures and transforms before binding. Apply each pose to the accepted rest shape without rewriting the rest data.

Keep unknown joints and extra influences. A deliberate reduction is a new derivative whose error is measured and rendered at the required poses.

### Attachments

<!-- @reference Humanoit 6612ede, [rigid fit](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/jewelry.js#L26-L110) and [surface pins](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/clothing/pattern-fit.js#L184-L252). -->

Fit a rigid attachment once to its carrier's measured surface at rest. Store the placement in the moving part's frame and apply that part's transform without skinning the attachment. Refit when the supporting rest shape changes.

Bind an attachment that follows a deforming mesh to a triangle, by barycentric weights and an offset in the triangle's frame. If the triangle collapses or its correspondence is lost, report the lost binding instead of snapping to another face.

## Weight sources

Join loose deforming pieces or make them rigid attachments. Use the first source that applies:

1. the source's own rig, when its joints map to the target;
2. transfer from a rigged body of the same kind and pose, or [weight inpainting](https://github.com/rin-23/RobustSkinWeightsTransferCode) between different shapes;
3. automatic weights from the skeleton, when the surface is one closed piece;
4. a [learned rigging model](diffusion/request.md#models), with the licenses of its code, weights and data checked and its joints corrected before its skin is adopted.

## Deformation proof

Accept a rig only after inspecting its consumer at rest, then under each control alone, then in combined poses and the shot sequence, under [correction rounds](../visual-debugging/correction-rounds.md). Cover every joint the use moves, each region that deforms without a joint, attachments and returns to rest.

Look for pinched joints, crossed weights, pieces left behind, layers passing through what carries them, and normals or materials that change with the pose.

Consider a learned deformer only for a commissioned correction the rig cannot reproduce, with verified usage rights for its data. Compare it with the rig alone on withheld poses, and report the residual error and the pose range tested.

### What survives export

Prove one representative export, import and deformation path before rigging more assets the same way. Compare source and imported deformation at matched times and views.

Reduce baked keys only within recorded error bounds, with a tighter displacement limit for each active contact and attachment socket from its permitted slip and clearance. Measure the error at the contact or attached point, through the whole joint chain.
