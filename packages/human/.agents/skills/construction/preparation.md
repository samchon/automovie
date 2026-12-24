# Human preparation

Prepare joint frames, section curves and contact sites apart from mesh, binding and appearance, so that each consumer pays only for its own. Prepare the joint subset once per rig and detail level, and keep one person's dimensions, controls and poses outside it.

Record each vertex's source part and station through joins and cuts, and remap attachments with them. Record the outer weld, lash roots and posterior contact line of a lid while the profile still identifies them.

## Round to stored precision

- Round skin weights to their stored values before baking correctives, lid, jaw and viseme targets or self-contact, so that inverse skinning uses the runtime's weights. Apportion a vertex's weights by largest remainder, so that they sum to full scale.
- Round rest positions and normals before fitting tongue contacts.
- A decoded skin must match the cold one bit for bit and encode to the same bytes.

## Store and restore

- Hold a prepared skin as a [store](../../../../../.agents/skills/optimization/reuse.md#decide). A colour edit leaves geometry and binding intact. A skeleton edit invalidates every binding that reads the changed frames.
- Add each table that construction or preparation reads to `prepareHumanSkinTableDigests`, or an edit of that table keeps serving the old skin.
- Check the byte budget, digest, format version, identity, tensor types and bounds before exposing restored data. Bound a compressed tensor's declared size by its stored bytes before allocating. Test truncated, altered and stale archives.
