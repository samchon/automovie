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

- Fit a permanent rigid attachment once at rest and move it with its part. Never skin it.
- For a temporary attachment, identify the two sites, local offset, allowed axes and interval. Reach the specified position and orientation at acquisition. If no alignment is specified, retain the incoming world pose in the new anchor's local frame.
- Follow the moving anchor throughout the hold. Use one trajectory for a shared prop and bring each hand to its own grip. Transfer ownership at the named cue without a world-space jump.
- Start departure from the outgoing pose and carry its velocity into the blend unless the author states a break. Check both sides of each switch, including an interrupted hold.
- Attach what follows the skin to a triangle, never a vertex number. Report a missing triangle without substituting another.
- After a mesh changes, check its weights and refit its attachments.
