# Human preparation

- Prepare joint frames, section curves and contact sites apart from mesh, binding and appearance so each consumer pays only for the scope it requests.
- Keep each preparation stage single-pass and bounded to the requested regions and detail level, reusing shared prepared geometry without redundant rebuilds.
- Round skin weights to their stored values before baking correctives, morph targets or self-contact, and rest positions and normals before fitting tongue contacts. The runtime reads the rounded values.
- Require a decoded skin to match the cold one bit for bit and encode to the same bytes.
