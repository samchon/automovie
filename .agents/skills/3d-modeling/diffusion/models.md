# 3D models

<!-- @reference Every linked page was opened on 2026-12-23. The Hunyuan3D terms are in the LICENSE of Hunyuan3D-2.1, the 2mv views in hy3dgen/shapegen/preprocessors.py of Hunyuan3D-2, and the TRELLIS variants in example_variant.py. -->

These facts were checked on 2026-12-23. Check the chosen model's documentation for input limits, available outputs and usage terms. A model that is not listed is as eligible as a listed one.

## Generators

Meshy, Tripo and Rodin are hosted services. Hunyuan3D and TRELLIS.2 are open weights.

| Model | Takes | Offers |
| --- | --- | --- |
| [Meshy](https://docs.meshy.ai/api/image-to-3d) | Text, up to four front-first views, or a mesh to retexture or remesh | Rest pose, triangle and topology controls, size estimates, and [rigging](https://docs.meshy.ai/api/rigging) of textured humanoids and four-legged animals |
| [Tripo](https://developers.tripo3d.com/en/docs/quick-start) | Text and a negative prompt, one image, keyed views with the front required, or a mesh to texture | Parts, retopology, seeds, size estimates, and [rigging](https://developers.tripo3d.com/en/docs/animations-rig) of humanoids and, by model version, four-, six- and eight-legged, winged, snake-like and aquatic bodies, with a check that names the type that fits |
| [Rodin](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5) | Text or up to five images, with materials from the first | Rest pose, symmetry, quality tiers, and [rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) with human, quadruped, bird, dragon and kaiju presets or a custom bone hierarchy |
| Hunyuan3D [2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [2mv](https://huggingface.co/tencent/Hunyuan3D-2mv) and [Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) | One image; front, left, back and right views in 2mv; shape conditions in Omni; a mesh to texture in Paint | Material channels |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | An image, or a mesh to texture | Materials with opacity, which must be enabled after export |

## Shape techniques

| Technique | Implementations |
| --- | --- |
| Geometry condition | [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) from points, voxels, boxes or a pose; [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) over TRELLIS; the [TRELLIS variants](https://github.com/microsoft/TRELLIS) from a mesh and a prompt |
| Texture on the given mesh | [Hunyuan3D-Paint](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) and [MV-Adapter](https://github.com/huanngzh/MV-Adapter); hosted in [Meshy](https://docs.meshy.ai/en/api/retexture) or [Tripo](https://developers.tripo3d.com/en/docs/models-texture) |
| Refinement of the given mesh | [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0) and [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D), with an image |
| Views rendered from the shape | [LooseControl](https://github.com/shariqfarooq123/LooseControl) for depth control from boxes; [StableGen](https://github.com/sakalond/StableGen) for projection onto the shape |
| Pose condition and rigging onto the given skeleton | [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni) for a human skeleton; [Rodin rigging](https://docs.hyper3d.ai/en/api-specification/rigging.md) for a custom bone hierarchy |

## Rigging models

For a body without a skeleton, use a model that predicts a skeleton and skin weights for its mesh:

- [UniRig](https://github.com/VAST-AI-Research/UniRig) covers people, animals and objects.
- [Puppeteer](https://github.com/Seed3D/Puppeteer) also animates the rigged mesh from a guiding video.
- [RigAnything](https://arxiv.org/abs/2502.09615) reports humanoids, quadrupeds, marine creatures and insects.

## Terms

Open weights may restrict regions or commercial services above a usage threshold. The license of Hunyuan3D, which UltraShape also uses, excludes the EU, UK and South Korea. TRELLIS.2 is under MIT.
