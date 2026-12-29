# Sources

Prefer an installed model if its appearance and controls fit. Otherwise choose an asset under [conditioning](conditioning.md). First check its form, scale and controls against the intended use on the item's own page.

Check the item's terms for credit and permission to publish the file in a public repository. Collection terms may differ.

Choose a motion clip whose joints map to the target rig and whose rest pose, units and frame times are known. If none fits, declare the motion.

## Channels

<!-- @reference The original channels were checked on 2026-12-23, including the dimensions unit of a Poly Haven texture. The NVIDIA and CodePawl SimReady cards and sample packages were read on 2026-12-27. -->

| Source | Offers | Terms |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license) | Photoreal models of common props and furniture, HDRIs for environment lighting and textures. Models exclude specific subjects. The [public API](https://api.polyhaven.com) supports scripted downloads. Its `info` gives physical texture `dimensions` in millimeters. | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/) | PBR materials and HDRIs for surfaces on crafted or recovered geometry | CC0 |
| [Kenney](https://kenney.nl/assets/category:3D) | Consistent low-poly kits and characters for identifiable stand-ins and fast blocking | CC0 |
| [NVIDIA SimReady](https://huggingface.co/datasets/nvidia/simready-assets) | OpenUSD props, appliances and workshop equipment. [Choose a package or GLB](#simready) by the surfaces and moving parts the shot needs. | CC BY 4.0 on the dataset. Check each package and its dependencies. |
| [CodePawl](https://huggingface.co/datasets/codepawl/abo-glb) | Real-scale GLB repacks of Amazon Berkeley Objects (`abo-glb`), Google Scanned Objects (`scanned-objects-glb`) and a [SimReady subset](https://huggingface.co/datasets/codepawl/simready-glb) | CC BY 4.0, each naming whom to credit |
| [Quixel Megascans](https://www.fab.com/sellers/Quixel%20Megascans) | Photoscanned assets, surfaces and vegetation, with a Fab account | The [Fab Standard License](https://www.fab.com/eula) allows commercial use and modification. Keep source scans out of public commits. |
| [100STYLE](https://www.ianxmason.com/100style/) | Stylized locomotion motion capture in BVH, all styles by one actor, for a body whose joints map to a person's | CC BY 4.0 |

### SimReady

<!-- @reference [NVIDIA's search and download guide](https://huggingface.co/spaces/nvidia/simready-central/blob/main/README.md), the NVIDIA mug and pliers manifests, licenses and OmniPBR notices, the CodePawl conversion notes and [CC BY 4.0 section 3](https://creativecommons.org/licenses/by/4.0/legalcode.en). -->

1. Search [SimReady Central](https://huggingface.co/spaces/nvidia/simready-central) by object or task. Confirm the item belongs to the public `nvidia/simready-assets` dataset.
2. Compare the preview and dimensions with the shot.
3. Search CodePawl by the same name, such as `dishware_mug_coffee_a01` or `handTool_pliers_circlip_a01`. For a missing GLB in this subset, check the original USD package.

Check the revision's `com.nvidia.simready.packaging.json` and `.metadata/LICENSE.txt`. Where applicable, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) allows commercial use, adaptation and redistribution.

When sharing, credit NVIDIA and other named parties. Link the source and license, retain supplied notices and identify changes including prior conversions.

Check separate terms before publishing source files. The mug's `OmniPBR.mdl`, for example, requires its own copyright, conditions and disclaimer.

Record the downloaded revision and any supplied package ID with the [frozen source](conditioning.md#frozen-source).

- If the GLB meets the shot's material and detail requirements and you need neither original textures nor joint definitions, fetch only `engine/<asset>/<asset>.glb` at a recorded CodePawl revision for uncompressed geometry and JPEG textures. Follow [GLB import](conditioning.md#import).
- Otherwise, choose `Download with hf` in SimReady Central. Run the pinned command for that package only. Preserve relative paths and check file hashes against `.metadata/com.nvidia.simready.packaging.bom.json` before [USD conversion](conditioning.md#openusd).
