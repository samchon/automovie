# Sources

Adopt an existing asset when it meets the required appearance and controls, and take it in under [Conditioning](conditioning.md). A collection that is not listed below is as eligible as a listed one. Before adoption, open the item's own page and check:

- its form, scale and controls against the use
- its own terms, which can differ from the collection's, and the credit they require
- whether those terms allow the file in a public repository

Choose a motion clip by the rig that plays it. Its joints must map to the target's joints, and its rest pose, units and frame times must be known. When no clip fits the rig, declare the motion.

## Channels

<!-- @reference The original channels were checked on 2026-12-23, including the dimensions unit of a Poly Haven texture. The NVIDIA and CodePawl SimReady cards and sample packages were read on 2026-12-27. -->

| Source | Offers | Terms |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license) | Photoreal models, HDRIs that suit environment light, and textures. Its models cover common props and furniture, not specific subjects. A [public API](https://api.polyhaven.com) serves scripted fetching, and its `info` gives a texture's physical `dimensions` in millimeters. | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/) | PBR materials and HDRIs for surfaces on crafted or recovered geometry | CC0 |
| [Kenney](https://kenney.nl/assets/category:3D) | Consistent low-poly kits and characters for identifiable stand-ins and fast blocking | CC0 |
| [NVIDIA SimReady](https://huggingface.co/datasets/nvidia/simready-assets) | OpenUSD props, appliances and workshop equipment. [Choose a package or GLB](#simready) by the surfaces and moving parts the shot needs. | CC BY 4.0 on the dataset. Check each package and its dependencies. |
| [CodePawl](https://huggingface.co/datasets/codepawl/abo-glb) | Real-scale GLB repacks of Amazon Berkeley Objects (`abo-glb`), Google Scanned Objects (`scanned-objects-glb`) and a [SimReady subset](https://huggingface.co/datasets/codepawl/simready-glb) | CC BY 4.0, each naming whom to credit |
| [Quixel Megascans](https://www.fab.com/sellers/Quixel%20Megascans) | Photoscanned assets, surfaces and vegetation, with a Fab account | The [Fab Standard License](https://www.fab.com/eula) allows commercial use and modification. Keep source scans out of public commits. |
| [100STYLE](https://www.ianxmason.com/100style/) | Stylized locomotion motion capture in BVH, all styles by one actor, for a body whose joints map to a person's | CC BY 4.0 |

### SimReady

<!-- @reference [NVIDIA's search and download guide](https://huggingface.co/spaces/nvidia/simready-central/blob/main/README.md), the NVIDIA mug and pliers manifests, licenses and OmniPBR notices, the CodePawl conversion notes and [CC BY 4.0 section 3](https://creativecommons.org/licenses/by/4.0/legalcode.en). -->

Search [SimReady Central](https://huggingface.co/spaces/nvidia/simready-central) by object or task. Confirm the result belongs to `nvidia/simready-assets`, which is public. Compare the preview and dimensions with the shot. Look up the same name in CodePawl, for example `dishware_mug_coffee_a01` or `handTool_pliers_circlip_a01`.

Check the selected revision's `com.nvidia.simready.packaging.json` and `.metadata/LICENSE.txt`. Where [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) applies, it allows commercial use, adaptation and redistribution. When sharing the result, credit NVIDIA and other named parties, link the source and license, retain supplied notices and identify changes including prior conversions. Before publishing source files, check their separate terms too. For example, the mug's `OmniPBR.mdl` requires its own copyright, conditions and disclaimer.

Record the downloaded revision and any supplied package ID with the [frozen source](conditioning.md#frozen-source).

- If the converted materials and detail suffice, fetch just `engine/<asset>/<asset>.glb` at a recorded CodePawl revision for uncompressed geometry and JPEG textures. Follow [GLB import](conditioning.md#import).
- If the GLB is missing or you need the original textures or joint definitions, choose `Download with hf` in SimReady Central. Use the pinned command for that package alone. Preserve relative paths and check file hashes against `.metadata/com.nvidia.simready.packaging.bom.json` before [USD conversion](conditioning.md#openusd).
