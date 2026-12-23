# 3D models

<!-- @reference Every linked page was opened on 2026-12-23. The Hunyuan3D terms are in the LICENSE of Hunyuan3D-2.1, the 2mv views in hy3dgen/shapegen/preprocessors.py of Hunyuan3D-2, and the TRELLIS variants in example_variant.py. -->

The facts on this page were checked on 2026-12-23. Check the chosen model's documentation for input limits, available outputs and usage terms. A model that is not listed is as eligible as a listed one.

## Generators

Meshy, Tripo and Rodin are hosted services; Hunyuan3D and TRELLIS.2 are open weights, TRELLIS.2 under MIT.

### Meshy

Meshy takes text, up to four front-first views or a mesh for retexturing or remeshing. It offers rest pose, triangle and topology controls, size estimates and [rigging](https://docs.meshy.ai/api/rigging) of textured humanoids and four-legged animals. See [image to 3D](https://docs.meshy.ai/api/image-to-3d).

### Tripo

Tripo accepts text and a negative prompt, one image, keyed views with the front required, or a mesh to texture. It offers parts, retopology, seeds and size estimates. Its [rigging](https://developers.tripo3d.com/en/docs/animations-rig) covers humanoids and, by model version, four-, six- and eight-legged, winged, snake-like and aquatic bodies. A rig check names the type that fits. See [quick start](https://developers.tripo3d.com/en/docs/quick-start).

### Rodin

Rodin takes text or up to five images, with materials from the first. It offers rest pose, symmetry, quality tiers and [rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) with human, quadruped, bird, dragon and kaiju presets or a custom bone hierarchy. See [Gen-2.5](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5).

### Hunyuan3D

Hunyuan3D takes one image, or front, left, back and right views in 2mv. Omni adds shape conditions, and Paint textures a given mesh. Beyond the mesh it delivers material channels. Its documentation is the repositories of [2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [2mv](https://huggingface.co/tencent/Hunyuan3D-2mv) and [Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni).

### TRELLIS.2

[TRELLIS.2](https://github.com/microsoft/TRELLIS.2) accepts an image or a mesh to texture. Its material output includes opacity, which must be enabled after export.

## Shape techniques

A geometry condition is taken by [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni), [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) and the [TRELLIS variants](https://github.com/microsoft/TRELLIS). Hunyuan3D-Omni takes point, voxel, box or pose conditions, SpaceControl works over TRELLIS, and the TRELLIS variants start from a mesh and a prompt.

Texture on the given mesh comes from [Hunyuan3D-Paint](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) and [MV-Adapter](https://github.com/huanngzh/MV-Adapter), or from hosted retexturing in [Meshy](https://docs.meshy.ai/en/api/retexture) or [Tripo](https://developers.tripo3d.com/en/docs/models-texture).

Refinement of the given mesh, together with an image, comes from [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0) and [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D).

Views rendered from the shape use [LooseControl](https://github.com/shariqfarooq123/LooseControl) for depth control from boxes, and [StableGen](https://github.com/sakalond/StableGen) for projection onto the shape.

For a body, match the technique to its skeleton. [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) takes a pose condition for a human skeleton. [Rodin rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) takes a custom bone hierarchy, and [UniRig](https://github.com/VAST-AI-Research/UniRig) predicts a skeleton and weights.

## Rigging models

Each of these predicts a skeleton and skin weights for a mesh.

- [UniRig](https://github.com/VAST-AI-Research/UniRig) covers people, animals and objects.
- [Puppeteer](https://github.com/Seed3D/Puppeteer) also animates the rigged mesh from a guiding video.
- [RigAnything](https://arxiv.org/abs/2502.09615) reports humanoids, quadrupeds, marine creatures and insects.

## Terms

Open weights may restrict regions or commercial services above a usage threshold. The Hunyuan3D license excludes the EU, UK and South Korea, and UltraShape uses the same license.
