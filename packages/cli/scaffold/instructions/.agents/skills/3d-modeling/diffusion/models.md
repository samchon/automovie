# 3D models

Use [model choice](../../production/model-choice.md) to check the exact endpoint or checkpoint. Match the available input views, required shape controls, moving parts and material channels before selecting a generator.

## Generators

| Candidate | Check the inputs | Check the result and controls |
| --- | --- | --- |
| [Meshy](https://docs.meshy.ai/api/image-to-3d) | For multiple images, confirm the four-view limit and supply the front first | Check rest pose, triangle count, topology, scale and [rig support](https://docs.meshy.ai/api/rigging) for the intended body |
| [Tripo](https://developers.tripo3d.com/en/docs/quick-start) | For keyed views, include the front. Check support for negative prompts or a mesh to texture | Check segmentation, retopology, seed and size controls. Use the [rig check](https://developers.tripo3d.com/en/docs/animations-rig) for the body and version |
| [Rodin](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5) | Verify the five-image limit and put the material reference first | Check rest pose, symmetry and quality tier. Match a [rig preset or custom hierarchy](https://docs.hyper3d.ai/en/api-specification/rigging.md) |
| [Hunyuan3D](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) | For [2mv](https://github.com/Tencent-Hunyuan/Hunyuan3D-2mv), supply front, left, back and right in order | Check material channels and whether the checkpoint accepts the required shape conditions |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Select image generation or texturing of an existing mesh | Enable opacity after export when required |

## Shape techniques

- For point, voxel, box or human pose constraints, check [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni). For TRELLIS, compare [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) with [mesh and prompt variants](https://github.com/microsoft/TRELLIS).
- To preserve geometry, texture the mesh with Hunyuan3D-Paint, TRELLIS.2 or [MV-Adapter](https://github.com/huanngzh/MV-Adapter). For hosted retexturing, check [Meshy](https://docs.meshy.ai/en/api/retexture) or [Tripo](https://developers.tripo3d.com/en/docs/models-texture).
- For image-guided mesh refinement, compare [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0) and [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D).
- For rendered views, use [LooseControl](https://github.com/shariqfarooq123/LooseControl) for depth control from boxes or [StableGen](https://github.com/sakalond/StableGen) for projection onto the shape.

## Rigging models

For a body without a skeleton, require predicted joints and skin weights. Check [UniRig](https://github.com/VAST-AI-Research/UniRig) for people, animals or objects, [Puppeteer](https://github.com/Seed3D/Puppeteer) for video-guided animation and [RigAnything](https://github.com/Isabella98Liu/RigAnything) for nonhuman bodies. Verify support for the exact anatomy and hierarchy.

## Terms

Check regional restrictions and commercial usage thresholds even for open weights. Reject Hunyuan3D and UltraShape where their license excludes the EU, UK or South Korea. These version, license and jurisdiction claims are unverified until checked against the linked provider documentation.
