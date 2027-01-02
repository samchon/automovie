# Sources

Prefer an installed model if its appearance and controls fit. Otherwise choose an asset under [conditioning](conditioning.md). First check its form, scale and controls against the intended use on the item's own page.

Check the item's terms separately from the collection's for credit and permission to publish the file in a public repository. License and channel claims in this page are unverified until checked against the linked terms.

Choose a motion clip whose joints map to the target rig and whose rest pose, units and frame times are known. If none fits, declare the motion.

## Channels

| Search | For | Check before use |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license) | Common props, furniture, HDRIs and textures | Confirm CC0 and read texture `dimensions` in millimeters from the [API](https://api.polyhaven.com) item `info` |
| [ambientCG](https://docs.ambientcg.com/license/) | PBR materials and HDRIs | Confirm CC0 and map scale on the target surface |
| [Kenney](https://kenney.nl/assets/category:3D) | Low-poly kits and characters for blocking | Confirm CC0 and match scale and style across the kit |
| [NVIDIA SimReady](https://huggingface.co/datasets/nvidia/simready-assets) | OpenUSD props, appliances and workshop equipment | [Choose a package or GLB](#simready) by the surfaces and moving parts needed. Check CC BY 4.0 and separate dependency terms |
| [CodePawl](https://huggingface.co/datasets/codepawl/abo-glb) | GLB repacks in `abo-glb`, `scanned-objects-glb` and the [SimReady subset](https://huggingface.co/datasets/codepawl/simready-glb) | Confirm scale and identify every party to credit under CC BY 4.0 |
| [Quixel Megascans](https://www.fab.com/sellers/Quixel%20Megascans) | Scans, surfaces and vegetation | Check account access and [Fab terms](https://www.fab.com/eula) for modification and commercial use. Keep source scans out of public commits |
| [100STYLE](https://www.ianxmason.com/100style/) | Stylized BVH locomotion | Check CC BY 4.0, the human joint mapping and whether a single actor's motion fits the cast |

### SimReady

1. Search [SimReady Central](https://huggingface.co/spaces/nvidia/simready-central) by object or task. Confirm the item belongs to the public `nvidia/simready-assets` dataset.
2. Compare the preview and dimensions with the shot.
3. Search [CodePawl](https://huggingface.co/datasets/codepawl/abo-glb) by the same name. The [SimReady subset](https://huggingface.co/datasets/codepawl/simready-glb) holds GLB repacks. For a missing GLB in this subset, check the original USD package.

Check the revision's `com.nvidia.simready.packaging.json` and `.metadata/LICENSE.txt`. Verify permission for commercial use, adaptation and redistribution under the applicable terms.

When sharing under CC BY 4.0, credit NVIDIA and other named parties. Link the source and license, retain supplied notices and identify changes including prior conversions.

Check separate terms before publishing source files. Retain required copyright, conditions and disclaimers for dependencies such as `OmniPBR.mdl`.

Record the downloaded revision and any supplied package ID with the [frozen source](conditioning.md#frozen-source).

- If the GLB meets the shot's material and detail requirements and you need neither original textures nor joint definitions, fetch only `engine/<asset>/<asset>.glb` at a recorded CodePawl revision for uncompressed geometry and JPEG textures. Follow [GLB import](conditioning.md#import).
- Otherwise, choose `Download with hf` in SimReady Central. Run the pinned command for that package only. Preserve relative paths and check file hashes against `.metadata/com.nvidia.simready.packaging.bom.json` before [USD conversion](conditioning.md#openusd).
