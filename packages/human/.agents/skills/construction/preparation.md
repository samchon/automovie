# Human preparation

- Prepare joint frames, section curves and contact sites separately from mesh, binding and appearance. Compute only what each consumer requests.
- Share [one skin topology](../../../../../.agents/skills/optimization/work.md#representation) across people at each detail level while the same parts meet along the same seams. Check the [transferred mesh](../../../../geometry/.agents/skills/verification/SKILL.md) before accepting it. Keep vertex correspondence across seams while fitting positions and binding weights to each person's measures, including differences between sides.
- Limit each stage to the requested regions and detail level. Run it once and reuse shared geometry without rebuilding it.
- Round skin weights to stored precision before baking correctives, morph targets or self-contact. Round rest positions and normals before fitting tongue contacts. The runtime reads the rounded values.
- Require a decoded skin to match the cold one bit for bit and encode to the same bytes.
