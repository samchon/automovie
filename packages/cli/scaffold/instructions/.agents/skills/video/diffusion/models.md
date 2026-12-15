# Video models

## Choose an endpoint

Choose an available endpoint that accepts the inputs needed to convey the required cues. Check which input roles can be combined and whether the endpoint edits, extends or generates from them.

Check the input format, reference limits, output duration, raster, aspect ratio and frame rate. Confirm audio input and sound generation separately. Check whether the endpoint exposes a seed, prompt rewriting or control strengths. Record the provider, model and endpoint in [project context](../../production/project-context.md#tools-and-operating-constraints).

Check the endpoint's media permissions, content policy and cost for the planned requests. For local models and adapters, check compatibility and the terms for the code and weights. If the model's output format differs from delivery, identify a conform before generation. Refer reserved choices and changes to scope or budget to the user.

The examples below illustrate different controls. Read the schema and guide for the endpoint you use. When a service offers the same model through several interfaces, verify the fields and available modes of the one you will submit to.

## Hint video and channels

### Video editing and reference generation

[Runway Aleph 2.0](https://docs.dev.runwayml.com/guides/models/) edits a source video using [targeted instructions](https://help.runwayml.com/hc/en-us/articles/52150503729171-Aleph-2-0-Prompting-Guide) and timed keyframes. Use an edit keyframe to show a change at a particular instant. Read the API's [input requirements](https://docs.dev.runwayml.com/assets/inputs/) before rendering the source and placing the keyframe.

[Seedance 2.5 on ModelArk](https://docs.byteplus.com/en/docs/ModelArk/seedance-2-5) distinguishes generation from a reference, editing and extension through the task type and prompt. Select the mode for the desired operation. Identify the edited or extended video separately from a video reference. ModelArk's [prompt guide](https://docs.byteplus.com/en/docs/ModelArk/seedance-2-5-prompt-guide) uses numbered references by media type in request order. Check the separate [audio switch](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) against the soundtrack plan.

[Kling 4.0 Omni](https://kling.ai/document-api/api/usage-guide/kling-4-0) gives the video to edit its own input type. Other references can supply a character, camera path or action. The dedicated image-to-video endpoint uses frame anchors. Its stand-alone keyframe mode takes images without the extra media roles of Omni Reference.

[Gemini Omni](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/edit-videos) edits a source video from a prompt. Select a version that accepts any image references your edit needs. For [extension](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos), check how much of the source appears in the returned clip.

[Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) derives edit controls from the source clip. For manual overrides, depth blur and pose strength are different settings. For example, the schema exposes coarse or precise pose, a depth blur value and a face-identity toggle. These signals can independently affect pose, proportions and identity.

### Layout and structural control

[LTX Layout to Render](https://docs.ltx.io/open-source-model/vfx-post-production/layout-to-render) takes a gray RGB layout and an art-directed first frame. Other [IC-LoRA adapters](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) guide the result with depth, edges, pose or tracks. Supported workflows adjust influence with `attention_strength` and spatial or spatiotemporal masks. Audio differs by workflow. The documented layout graph for ComfyUI is silent, while the native pipeline generates new audio.

[MiniMax H3 Max 3D-to-video on fal](https://fal.ai/models/minimax/h3-max/3d-to-video/api) takes a previs video, with optional appearance references. The source supplies shot layout, camera and timing. Use the prompt to identify proxies or explain their movement. The documented schema takes no separate frame anchor or continuation clip.

[Wan VACE](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) offers control tasks such as depth, pose, scribble and layout guidance. Select the task that accepts the rendered representation. Its frame extension recipe uses selected frames and a temporal mask.

[Cosmos Transfer](https://github.com/nvidia-cosmos/cosmos-transfer2.5/blob/main/docs/inference.md) gives each supported signal its own weight and optional region mask. Check the checkpoint and backend before combining signals. [AnimateDiff SDXL](https://github.com/guoyww/AnimateDiff/blob/sdxl/README.md) can use a compatible image checkpoint and LoRA for appearance.

### Geometry and material channels

[DiffusionRenderer](https://github.com/nv-tlabs/diffusion-renderer) takes geometry and material channels plus environment lighting. Check the full channel contract before choosing it.

## Still-frame generation

[Veo 3.1](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) supports first-frame and first-and-last-frame generation. Check which variant accepts asset images. Use each frame as an anchor only when it occupies the corresponding input field. An asset reference supplies identity or appearance without serving as a timed frame. Its [extension endpoint](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-videos) takes a prior clip for continuation.

## Other roles

[Kling Motion Control](https://kling.ai/quickstart/motion-control-user-guide) transfers motion to one person. Choose the documented orientation mode based on whether the motion video or image supplies orientation. Use an isolated subject when a scene has several people.

[Wan2.2](https://github.com/Wan-Video/Wan2.2) has separate speech-to-video and character animation workflows. [InfiniteTalk](https://github.com/MeiGen-AI/InfiniteTalk) takes one speaker. [MultiTalk](https://github.com/MeiGen-AI/MultiTalk) can bind separate audio tracks to different speakers.
