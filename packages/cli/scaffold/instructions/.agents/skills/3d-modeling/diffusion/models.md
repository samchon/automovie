# 3D models

Use [model choice](../../production/model-choice.md) to verify the requirements and terms for the exact version. The comparisons below date from 2026-12-23.

## Generators

| Model | Takes | Offers |
| --- | --- | --- |
| Meshy (hosted), [image to 3D](https://docs.meshy.ai/api/image-to-3d) | Text, up to four views (front first), or a mesh for retexturing or remeshing | Rest pose, triangle and topology controls, size estimates and [rigging](https://docs.meshy.ai/api/rigging) of textured humanoids and four-legged animals |
| Tripo (hosted), [quick start](https://developers.tripo3d.com/en/docs/quick-start) | Text and a negative prompt, one image, keyed views with the front required, or a mesh to texture | Parts, retopology, seeds, size estimates and [rigging](https://developers.tripo3d.com/en/docs/animations-rig) of humanoids and, by model version, four-, six- and eight-legged, winged, snake-like and aquatic bodies. A rig check names the type that fits. |
| Rodin (hosted), [Gen-2.5](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5) | Text or up to five images, with materials from the first | Rest pose, symmetry, quality tiers and [rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) with human, quadruped, bird, dragon and kaiju presets or a custom bone hierarchy |
| Hunyuan3D (open weights), [2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [2mv](https://huggingface.co/tencent/Hunyuan3D-2mv), [Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) | One image, or front, left, back and right views in 2mv | Material channels. Omni adds shape conditions, and Paint textures a given mesh. |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2), open weights under MIT | An image or a mesh to texture | Materials with opacity. Enable opacity after export. |

## Shape techniques

- For geometry conditioning, [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) takes point, voxel, box or pose conditions. [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) works over TRELLIS, and the [TRELLIS variants](https://github.com/microsoft/TRELLIS) start from a mesh and a prompt.
- Texture a mesh with [Hunyuan3D-Paint](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) or [MV-Adapter](https://github.com/huanngzh/MV-Adapter). For hosted retexturing, use [Meshy](https://docs.meshy.ai/en/api/retexture) or [Tripo](https://developers.tripo3d.com/en/docs/models-texture).
- [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0) and [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D) refine a mesh from an image.
- For rendered views, use [LooseControl](https://github.com/shariqfarooq123/LooseControl) for depth control from boxes, and [StableGen](https://github.com/sakalond/StableGen) for projection onto the shape.
- Hunyuan3D-Omni accepts a human pose condition. Rodin rigging accepts a custom bone hierarchy. Use a rigging model for bodies without a skeleton.

## Rigging models

Each model predicts a skeleton and skin weights for a mesh.

- [UniRig](https://github.com/VAST-AI-Research/UniRig) covers people, animals and objects.
- [Puppeteer](https://github.com/Seed3D/Puppeteer) also animates the rigged mesh from a guiding video.
- [RigAnything](https://arxiv.org/abs/2502.09615) reports humanoids, quadrupeds, marine creatures and insects.

## Terms

Open weights may restrict regions or commercial services above a usage threshold. Hunyuan3D and UltraShape share a license excluding the EU, UK and South Korea.
