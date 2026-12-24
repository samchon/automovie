# Conditioning

## Sources

Adopt an existing asset when it meets the required appearance and controls. Read the item's own terms, which can differ from the collection's, for the credit they require and whether they allow the file in a public repository.

Choose a motion clip whose joints map to the target's and whose rest pose, units and frame times are known. When none fits the rig, declare the motion.

## Frozen source

Freeze the file, its sidecars and hashes locally before any tool reads them. Record beside it the origin, the usage terms and the date they were checked. For a generated mesh, also record the model, version, seed, prompt, inputs, settings, job identifier and the plan whose terms cover the output.

Keep the original apart from its derivatives. Record each derivative's source and the recipe that reproduces it.

## Conditioning steps

Convert units, axes and handedness in one named step and verify a known dimension. Preserve the pivot and attachments of a hinged or mounted part.

Clean or reduce a mesh only for a measured defect or cost, keeping the shape and the parts the consumer uses:

- Distinguish splits at texture seams from open geometry, and intended separate sheets from duplicates, before welding.
- Reduce before binding a skin, for the closest required view, and keep the [parts that view needs](crafting/construction.md#form-tiers).
- After remeshing a textured asset, make new UVs and bake from the frozen source.

Measure rendering cost on the lowest-spec host the delivery must support, or report that host as untested.

## Variation

Keep the mesh when a transform, changed bone lengths or a coarse lattice gives the variation. Write a [generating definition](crafting/SKILL.md) when the count, the structure or one independent dimension changes.

## Final check

Load the derivative through its consumer. Judge it under [form inspection](inspection.md) beside the frozen source, at the views and motion it is used for.
