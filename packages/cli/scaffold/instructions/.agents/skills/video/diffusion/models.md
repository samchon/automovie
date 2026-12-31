# Video models

Follow [model choice](../../production/model-choice.md). Verify which input roles the required edit, extension or generation mode accepts together. Check audio input separately from sound generation. Version, feature and license claims in these lists are unverified until checked against the linked provider documentation.

## Editing and reference generation

Use an edit request to change the submitted video. For a new video borrowing a character, camera path or action, choose reference generation. For precisely timed changes, look for timed keyframes.

- For [Runway Aleph](https://docs.dev.runwayml.com/guides/models/), check [input requirements](https://docs.dev.runwayml.com/assets/inputs/) before rendering the source. Use targeted instructions and timed keyframes where supported.
- For [Seedance on ModelArk](https://docs.byteplus.com/en/docs/ModelArk/seedance-2-5), verify how task type and prompt distinguish reference generation, editing and extension. Identify the edited or extended video separately from a video reference. Check reference numbering by media type and request order. Verify the [audio switch](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) against the soundtrack plan.
- For [Kling Omni](https://kling.ai/document-api/api/usage-guide/kling-4-0), check whether a distinct input type separates the edit source from character, camera path or action references. Verify which media roles can be combined with frame anchors and standalone keyframes.
- For [Gemini Omni](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/edit-videos), select a version that accepts any image references the edit needs. For [extension](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos), check how much of the source appears in the returned clip.
- For [Luma Ray](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/), check overrides for pose precision, depth blur and face identity before relying on controls derived from the clip.

## Layout and structural control

| Input | Look for |
| --- | --- |
| The coarse render | A layout-to-video or previs-to-video endpoint |
| A rendered [channel](../../motion/shot.md#preserve-the-cue) | A control or adapter for that signal |
| Several channels | A weight and region mask per channel |
| A base image checkpoint | A video model that accepts it with its adapters |
| Geometry, material and lighting channels | A model whose full channel contract the render meets |

- For [LTX Layout to Render](https://docs.ltx.io/open-source-model/vfx-post-production/layout-to-render), prepare a gray RGB layout and an art-directed first frame. Check sound generation separately for ComfyUI and the native pipeline.
- Match [IC-LoRA adapters](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) to depth, edges, pose or tracks. Check `attention_strength` and spatial or spatiotemporal masks.
- For [MiniMax H3 Max](https://fal.ai/models/minimax/h3-max/3d-to-video/api), supply a previs video for layout, camera and timing. Verify appearance references. Never assume a separate frame anchor or continuation clip is accepted.
- For [Wan VACE](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md), match depth, pose, scribble or layout guides to the selected task. Supply selected frames and a temporal mask for frame extension.
- For [Cosmos Transfer](https://github.com/nvidia-cosmos/cosmos-transfer2.5/blob/main/docs/inference.md), check the checkpoint and backend before combining signals. Set each weight and region mask separately.
- For [AnimateDiff SDXL](https://github.com/guoyww/AnimateDiff/blob/sdxl/README.md), check the image checkpoint and LoRA for compatibility.
- For [DiffusionRenderer](https://github.com/nv-tlabs/diffusion-renderer), supply geometry and material channels with environment lighting.

## Still-frame generation

Submit images in the frame anchor field for a fixed instant or the asset reference field for identity or appearance without timing.

For [Veo](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate), check first-frame, first-and-last-frame and asset-image support by variant. For [extension](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos), supply the prior clip.

## Speech and motion transfer

| Need | Look for |
| --- | --- |
| Dialogue on a finished face | A dubbing model binding one audio track per speaker |
| Motion moved to another performer | A motion transfer model supporting the body and performer count and identifying the selected subject |
| A longer take | An extension endpoint, checking how much of the source it returns |

- For [Kling Motion Control](https://kling.ai/quickstart/motion-control-user-guide), isolate one subject and check whether the motion video or image supplies orientation.
- For [Wan2.2](https://github.com/Wan-Video/Wan2.2), choose speech-to-video or character animation by the requested transfer.
- For [InfiniteTalk](https://github.com/MeiGen-AI/InfiniteTalk) or [MultiTalk](https://github.com/MeiGen-AI/MultiTalk), verify speaker count and binding of separate audio tracks.
