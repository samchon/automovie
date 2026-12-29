# Human preparation

Prepare joint frames, section curves and contact sites separately from mesh, binding and appearance.

Run each required stage once, limited to the regions and detail each consumer requests. Reuse shared geometry.

## Mesh transfer

Share one skin topology at each detail level while the same parts meet along the same seams. Preserve vertex correspondence across seams. Fit positions and weights to each person's measurements, including differences between sides.

Check transfers with unchanged connectivity and with crossings gained or lost. Measure each transferred vertex's distance from the target surface. Check vertex normals and face winding independently against that surface.

## Stored precision

Fit to the rounded values the runtime reads.

- Round skin weights to stored precision before baking corrections, morph targets or self-contact.
- Round rest positions and normals before fitting tongue contacts.

## Archive checks

Require the decoded skin to match a freshly prepared skin bit for bit for the requested data. Re-encode with the same options and require identical bytes.

A draw-only archive may omit material coordinates. In that case, require identical meshes and posed positions. Verify that coordinate lookup and self-contact preparation reject the omission.
