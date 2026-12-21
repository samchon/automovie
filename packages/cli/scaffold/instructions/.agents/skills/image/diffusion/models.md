# Image models

For new references, check input roles and views. For shot frames, compare structural controls against the geometry required. For local edits, compare region controls and preservation.

## Reference generation and instruction edits

[OpenAI GPT Image](https://developers.openai.com/api/docs/guides/image-generation) has generation and edit routes. Supported Image API edits apply a mask or markup to the first input. A mask guides generation. Check the [prompting guide](https://developers.openai.com/api/docs/guides/image-prompting) and the model's output support.

[Gemini image generation](https://aistudio.google.com/docs/image-generation), also called Nano Banana, combines references and edits over conversational turns. Check the chosen model's reference and output controls. Generated images carry SynthID.

[FLUX 3 Image](https://docs.bfl.ml/flux_3/flux3_image_overview.md) combines references, instruction edits and [bounding boxes](https://docs.bfl.ml/flux_3/flux3_image_bounding_boxes.md). It uses each box to place or edit an element. [Klein](https://docs.bfl.ml/flux_3/flux3_image_klein.md) has downloadable weights under the FLUX Kommunity License and its own prompt upsampling guidance.

[Seedream](https://docs.byteplus.com/en/docs/modelark/image-generation-api) supports reference generation and instruction edits. Where supported, request a related-image set through its sequential generation mode.

[Midjourney](https://docs.midjourney.com/hc/en-us/articles/36285124473997-Omni-Reference) uses Omni Reference to bind a subject where the selected version supports it. Use its separate [style references](https://docs.midjourney.com/hc/en-us/articles/32180011136653-Style-Reference) for medium, color or texture.

[Qwen-Image-Edit-2511](https://huggingface.co/Qwen/Qwen-Image-Edit-2511) edits and combines reference subjects with Apache-2.0 weights. [Qwen-Image-2.1](https://huggingface.co/Qwen/Qwen-Image-2.1) adds native RGBA generation and editing under a research license. The family's licenses are not interchangeable.

## Stable Diffusion

[Stable Diffusion XL](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0) provides an open checkpoint family for generation and adaptation, including compatible structural and image-reference adapters. SDXL 1.0 uses CreativeML Open RAIL++-M. Check a fine-tune's additional terms separately.

[Stable Diffusion 3.5](https://huggingface.co/stabilityai/stable-diffusion-3.5-large) is a separate family under the Stability Community License. Its official [ControlNets](https://huggingface.co/stabilityai/stable-diffusion-3.5-controlnets) provide Canny, depth and blur conditioning for 3.5 Large. That does not establish compatibility with SDXL or every 3.5 variant.

## Structure and identity adapters

[ControlNet](https://huggingface.co/docs/diffusers/en/using-diffusers/controlnet) guides edges, pose or depth. [IP-Adapter](https://huggingface.co/docs/diffusers/en/using-diffusers/ip_adapter) guides appearance or identity. Match each to the base checkpoint. Tune separate scales under [render control](conditioning.md#routes) where supported.

Check the base, adapters including character LoRAs, face encoder and annotator separately. Verify weight licenses independently of code licenses.

## Multi-view and finishing

[MV-Adapter](https://github.com/huanngzh/MV-Adapter) generates related views with compatible SDXL or SD2.1 bases, including image- and geometry-conditioned variants. Choose the variant that suits the [turnaround views](../turnaround-views.md).

[Magnific](https://docs.magnific.com/llms.txt) exposes separate precision and creative upscalers. [Finishing](finishing.md#upscaling) sets which one an accepted image takes.
