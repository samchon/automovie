# Human preparation

- Prepare joint frames, section curves and contact sites apart from mesh, binding and appearance, so that each consumer pays only for its own. Keep one person's dimensions, controls and poses outside the shared joint subset.
- Record each vertex's source part and station through joins and cuts, and the outer weld, lash roots and posterior contact line of a lid while the profile still identifies them.
- Round skin weights to their stored values before baking correctives, lid, jaw and viseme targets or self-contact, and rest positions and normals before fitting tongue contacts. The runtime reads the rounded values.
- Apportion a vertex's rounded weights by largest remainder, so that they sum to full scale.
- Require a decoded skin to match the cold one bit for bit and encode to the same bytes.
- Add each table that construction or preparation reads to `prepareHumanSkinTableDigests`, or an edit of that table keeps serving the old skin.
- Bound a compressed tensor's declared size by its stored bytes before allocating.
