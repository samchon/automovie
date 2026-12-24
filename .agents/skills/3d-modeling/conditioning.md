# Conditioning

## Sources

Adopt an existing asset when it meets the required appearance and controls. Read the item's own terms, which can differ from the collection's, for the credit they require and whether they allow the file in a public repository.

Choose a motion clip whose joints map to the target's and whose rest pose, units and frame times are known. When none fits the rig, declare the motion.

### Collections

<!-- @reference Every linked page was opened on 2026-12-23. The dimensions unit was compared with the published entry of one Poly Haven texture. -->

These facts were checked on 2026-12-23. A collection that is not listed is as eligible as a listed one.

| Collection | Offers | Terms |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license) | Photoreal models, HDRIs for environment light, and textures. Its models are fewer and cover common props and furniture, not specific subjects. Its [public API](https://api.polyhaven.com) serves scripted fetching, and `info` gives a texture's physical `dimensions` in millimeters. | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/) | PBR materials and HDRIs for surfaces on crafted or recovered geometry | CC0 |
| [Kenney](https://kenney.nl/assets/category:3D) | Consistent low-poly kits and characters in a coarse, uniform style, for identifiable stand-ins and fast blocking | CC0 |
| [codepawl](https://huggingface.co/datasets/codepawl/abo-glb) | Real-scale GLB repacks of Amazon Berkeley Objects (`abo-glb`), Google Scanned Objects (`scanned-objects-glb`) and NVIDIA SimReady (`simready-glb`) | CC BY 4.0; each names whom to credit |
| [Quixel Megascans](https://www.fab.com/sellers/Quixel%20Megascans) | Photoscanned assets, surfaces and vegetation, with a Fab account | [Fab Standard License](https://www.fab.com/eula): commercial use and modification. Keep source scans out of public commits. |
| [100STYLE](https://www.ianxmason.com/100style/) | Stylized locomotion motion capture in BVH, with one actor performing all styles, for a body whose joints map to a person's | CC BY 4.0, with its credit |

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
