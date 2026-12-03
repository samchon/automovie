# 3D models

Check the chosen model's documentation for input limits, available outputs and usage terms.

## Generators

Meshy, Tripo and Rodin are hosted services. Hunyuan3D and TRELLIS.2 publish weights.

### Meshy

Meshy separates [image to 3D](https://docs.meshy.ai/en/api/image-to-3d), [multiview](https://docs.meshy.ai/en/api/multi-image-to-3d), [retexture](https://docs.meshy.ai/en/api/retexture) and [rigging](https://docs.meshy.ai/en/api/rigging). Check the model's triangle count and topology controls.

### Tripo

The [Tripo quick start](https://developers.tripo3d.com/en/docs/quick-start) routes text, images and multiview by model family. The [H Series multiview endpoint](https://developers.tripo3d.com/en/docs/generation-multiview-to-model/standard) requires a front view and at least two images. Check the chosen operation for parts, retopology, seed and rigging support.

### Rodin

Rodin takes text or up to five images, with materials from the first. It offers rest pose, symmetry, quality tiers and custom [rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md). See [Gen-2.5](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5).

### Hunyuan3D

[Hunyuan3D 2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) takes an image and offers Paint for material maps on a mesh. [2mv](https://huggingface.co/tencent/Hunyuan3D-2mv) takes named views. [Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) adds shape conditions.

### TRELLIS.2

[TRELLIS.2](https://github.com/microsoft/TRELLIS.2) generates from an image and has a mesh texturing pipeline. Check the exported material's alpha mode when the asset needs opacity from its map.

## Shape techniques

[Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) takes point, voxel, box or pose conditions. [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) adds spatial control to TRELLIS. [TRELLIS](https://github.com/microsoft/TRELLIS) provides variants and localized edits.

Texture on the given mesh comes from [Hunyuan3D-Paint](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) and [MV-Adapter](https://github.com/huanngzh/MV-Adapter), or from hosted retexturing in [Meshy](https://docs.meshy.ai/en/api/retexture) or [Tripo](https://developers.tripo3d.com/en/docs/models-texture).

Refinement of the given mesh comes from [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0) and [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D).

Views rendered from the shape use [LooseControl](https://github.com/shariqfarooq123/LooseControl) for depth control from boxes, and [StableGen](https://github.com/sakalond/StableGen) for projection in Blender.

Bodies use the pose condition of [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni), [Rodin rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) with a custom bone hierarchy, and [UniRig](https://github.com/VAST-AI-Research/UniRig).

## Terms

Check hosted terms and retention for the selected plan. Check the weights' release terms before adopting a local model. The [Hunyuan3D 2.1 license](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE) lists territories the grant excludes.
