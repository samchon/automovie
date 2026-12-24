# Rigging

- Use the skeleton an installed package provides for the kind of body you rig, where there is one.
- Change a body's proportions only on the user's choice, and tell the motion owner the new bone lengths.
- Accept a rig only after its consumer has drawn the rest pose, each control alone and the poses of the shot.

## Binding

Bind in the skeleton's rest pose, and check that the importer shows the mesh in that pose. Join a loose piece to the skin or attach it rigidly. Keep unknown joints and extra influences. When you reduce them, measure and draw the error.

Take weights from the first source that fits:

1. the rig the mesh came with, when its joints map to the skeleton you need
2. a rigged body of the same kind, by nearest surface or [weight inpainting](https://github.com/rin-23/RobustSkinWeightsTransferCode)
3. automatic weights, for one closed surface
4. a learned rigging model whose licenses allow the use

## Attachments

- Fit a rigid attachment once at rest and move it with its part. Never skin it.
- Fasten what follows the skin to a triangle, never to a vertex number. When the triangle is gone, report it instead of taking another.
- After a mesh changes, check its weights and refit its attachments.
