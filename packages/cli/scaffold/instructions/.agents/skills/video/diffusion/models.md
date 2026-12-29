# Video models

<!-- @reference Every linked page was opened on 2026-12-23 except the ModelArk and Kling 4.0 pages, whose text needs a browser. -->

Follow [model choice](../../production/model-choice.md). Verify which input roles the required edit, extension or generation mode accepts together. Check audio input separately from sound generation.

The comparisons date from 2026-12-23. The ModelArk and Kling 4.0 Omni pages required a browser and remain unverified.

## Editing and reference generation

Editing changes the submitted video. Reference generation uses its character, camera path or action in a new video. For precisely timed changes, look for timed keyframes.

- [Runway Aleph 2.0](https://docs.dev.runwayml.com/guides/models/) edits a source video using [targeted instructions](https://help.runwayml.com/hc/en-us/articles/52150503729171-Aleph-2-0-Prompting-Guide) and timed keyframes. Read the API's [input requirements](https://docs.dev.runwayml.com/assets/inputs/) before rendering the source.
- For [Seedance 2.5 on ModelArk](https://docs.byteplus.com/en/docs/ModelArk/seedance-2-5), verify how task type and prompt distinguish reference generation, editing and extension. Identify the edited or extended video separately from a video reference. Check the [prompt guide](https://docs.byteplus.com/en/docs/ModelArk/seedance-2-5-prompt-guide) for reference numbering by media type and request order. Verify the [audio switch](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) against the soundtrack plan.
- For [Kling 4.0 Omni](https://kling.ai/document-api/api/usage-guide/kling-4-0), check whether a distinct input type separates the edit source from character, camera path or action references. Verify whether image-to-video uses frame anchors and whether standalone keyframe mode accepts images alone or also the other media roles of Omni Reference.
- [Gemini Omni](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/edit-videos) edits a source video from a prompt. Select a version that accepts any image references your edit needs. For [extension](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos), check how much of the source appears in the returned clip.
- [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) derives edit controls from the source clip. For manual overrides, the schema exposes pose precision, depth blur and a face-identity toggle.

## Layout and structural control

| Input | Look for |
| --- | --- |
| The coarse render | A layout-to-video or previs-to-video endpoint |
| A rendered [channel](../../motion/shot.md#preserve-the-cue) | A control or adapter for that signal, such as depth, edges, pose or tracks |
| Several channels | A weight and region mask per channel |
| A base image checkpoint | A video model that accepts it with its adapters |
| Geometry, material and lighting channels | A model whose full channel contract the render meets |

- [LTX Layout to Render](https://docs.ltx.io/open-source-model/vfx-post-production/layout-to-render) takes a gray RGB layout and an art-directed first frame. The documented layout graph for ComfyUI is silent, while the native pipeline generates new audio.
- Other [IC-LoRA adapters](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) guide the result with depth, edges, pose or tracks. Supported workflows adjust influence with `attention_strength` and spatial or spatiotemporal masks.
- [MiniMax H3 Max 3D-to-video on fal](https://fal.ai/models/minimax/h3-max/3d-to-video/api) takes a previs video for shot layout, camera and timing, with optional appearance references. Its documented schema takes no separate frame anchor or continuation clip.
- [Wan VACE](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) offers control tasks such as depth, pose, scribble and layout guidance. Its frame extension recipe uses selected frames and a temporal mask.
- [Cosmos Transfer](https://github.com/nvidia-cosmos/cosmos-transfer2.5/blob/main/docs/inference.md) gives each supported signal its own weight and optional region mask. Check the checkpoint and backend before combining signals.
- [AnimateDiff SDXL](https://github.com/guoyww/AnimateDiff/blob/sdxl/README.md) can use a compatible image checkpoint and LoRA for appearance.
- [DiffusionRenderer](https://github.com/nv-tlabs/diffusion-renderer) takes geometry and material channels plus environment lighting.

## Still-frame generation

Submit images in the frame anchor field for a fixed instant or the asset reference field for identity or appearance without timing.

[Veo 3.1](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) supports first-frame and first-and-last-frame generation. Check which variant accepts asset images. Its [extension endpoint](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos) takes a prior clip for continuation.

## Speech and motion transfer

| Need | Look for |
| --- | --- |
| Dialogue on a finished face | A dubbing model binding one audio track per speaker |
| Motion moved to another performer | A motion transfer model supporting the body and performer count and identifying the selected subject |
| A longer take | An extension endpoint, checking how much of the source it returns |

- [Kling Motion Control](https://kling.ai/quickstart/motion-control-user-guide) transfers motion to one person, with the orientation taken from the motion video or the image by mode. Use an isolated subject when a scene has several people.
- [Wan2.2](https://github.com/Wan-Video/Wan2.2) has separate speech-to-video and character animation workflows.
- [InfiniteTalk](https://github.com/MeiGen-AI/InfiniteTalk) supports one or more speakers. [MultiTalk](https://github.com/MeiGen-AI/MultiTalk) can bind separate audio tracks to different speakers.
