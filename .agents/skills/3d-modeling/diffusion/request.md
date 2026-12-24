# Generation

Use the model the commission names. Otherwise choose one whose documented inputs, outputs and usage terms fit the asset. Give it the most specific input available: an existing shape, then images, then text.

Ask for one subject per generation, in rest pose, with moving parts apart and material channels without baked light. Expect a wrong size and facing, holes, loose pieces and a first-guess rig in every result, and take it into the project under [conditioning](../conditioning.md). On failure, try a cleaner input or another seed.

## Images

Show one uncropped subject on a plain or transparent background, in even diffuse light, from a distance with a long lens. Shadows become texture and perspective becomes geometry.

Keep each small part the use needs readable and apart from its neighbours. Glass, mirrors and hair reconstruct poorly, so give them an opaque reference or build them in code.

For several views, follow the model's view list and order, and keep light, style, distance and scale consistent.

### Pose

Use the target skeleton's rest pose, with moving parts apart and nothing occluding the body.

## Shapes

Choose a technique by what must hold:

| Must hold | Technique |
| --- | --- |
| The layout and proportions, while detail is added | A geometry condition from points, boxes, voxels or a mesh |
| Exact geometry | Texture on the given mesh, once its shape is final |
| The silhouette, while surface detail is added | Refinement of a mesh already near the final shape |
| The layout, when the model takes no shape | Images restyled from rendered depth or normals |
| A body's skeleton | A pose condition made for that anatomy, or a rest-pose body rigged to exactly those joints |

## Models

<!-- @reference Every linked page was opened on 2026-12-23. The Hunyuan3D terms are in the LICENSE of Hunyuan3D-2.1. -->

These facts were checked on 2026-12-23. A model that is not listed is as eligible as a listed one.

| Task | Models |
| --- | --- |
| Generate from text or images | Hosted: [Meshy](https://docs.meshy.ai/api/image-to-3d), [Tripo](https://developers.tripo3d.com/en/docs/quick-start), [Rodin](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5). Open weights: [Hunyuan3D](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2). |
| Condition on a shape or a human pose | [Hunyuan3D-Omni](https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni), [SpaceControl](https://github.com/spacecontrol3d/spacecontrol) |
| Texture a given mesh | Hunyuan3D-Paint, TRELLIS.2, [MV-Adapter](https://github.com/huanngzh/MV-Adapter), Meshy, Tripo |
| Refine a given mesh | [UltraShape](https://github.com/PKU-YuanGroup/UltraShape-1.0), [DetailGen3D](https://github.com/VAST-AI-Research/DetailGen3D) |
| Rig a mesh | [UniRig](https://github.com/VAST-AI-Research/UniRig), [Puppeteer](https://github.com/Seed3D/Puppeteer), [Rodin](https://docs.hyper3d.ai/en/api-specification/rigging.md) with a custom bone hierarchy |

The license of Hunyuan3D, which UltraShape also uses, excludes the EU, UK and South Korea.
