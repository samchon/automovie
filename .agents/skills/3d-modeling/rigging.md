# Rigging

- Use an installed skeleton for that body type when available.
- Change proportions only by user choice. Give the motion owner the new bone lengths.
- Accept a rig only after its consumer draws the rest pose, each control alone and the shot's poses.

## Binding

- Bind in the skeleton's rest pose and verify that the imported mesh shows it.
- Join loose pieces to the skin or attach them rigidly.
- Keep unknown joints and extra influences. If you reduce either, measure and draw the error.

Use the first suitable weight source.

1. The original rig if its joints map to the required skeleton
2. Weights derived from the correspondence between the generated surface and its skeleton
3. A rigged body of the same kind, by corresponding vertices, then by nearest surface or weight inpainting for unmatched vertices
4. Automatic weights for one closed surface
5. A learned rigging model whose license permits the commissioned use

## Attachments

- Fit a rigid attachment once at rest and move it with its part. Never skin it.
- Attach what follows the skin to a triangle, never a vertex number. Report a missing triangle without substituting another.
- After a mesh changes, check its weights and refit its attachments.
