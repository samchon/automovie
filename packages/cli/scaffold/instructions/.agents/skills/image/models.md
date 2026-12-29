# Image models

<!-- @reference Every linked page was opened on 2026-12-23 except the Seedream page, whose text needs a browser; OpenAI Images 2.6 animated GIF limits were checked on 2026-12-26. -->

Follow [model choice](../production/model-choice.md). Before planning requests, verify the endpoint's input roles, reference limits, masks, controls, output sizes, alpha support, rewriting and seed behavior. Hosted endpoints and downloadable weights can differ in controls and licensing.

The comparisons date from 2026-12-23 except the GIF limits (2026-12-26). Seedream remains unverified because its documentation requires a browser.

## Reference generation and instruction edits

| Need | Look for |
| --- | --- |
| Consistent subject | Subject references and per-request limit |
| Consistent look | A style reference apart from the subject reference |
| A change in one place | A mask, box or markup. Check whether it confines the edit or only guides it |
| A related set | A mode that generates the set in one request |
| Transparency | An alpha output |

- [OpenAI GPT Image](https://developers.openai.com/api/docs/guides/image-generation) has generation and edit routes. Supported Image API edits apply a mask or markup to the first input, and a mask only guides generation. Follow its [prompting guide](https://developers.openai.com/api/docs/guides/image-prompting) and [animated GIF limits](#animated-gifs).
- [Gemini image generation](https://aistudio.google.com/docs/image-generation), also called Nano Banana, combines references and edits over conversational turns. Generated images carry SynthID.
- [FLUX 3 Image](https://docs.bfl.ml/flux_3/flux3_image_overview.md) combines references, instruction edits and [bounding boxes](https://docs.bfl.ml/flux_3/flux3_image_bounding_boxes.md) to place or edit individual elements. [Klein](https://docs.bfl.ml/flux_3/flux3_image_klein.md) has downloadable weights under the FLUX Kommunity License and its own prompt upsampling guidance.
- For [Seedream](https://docs.byteplus.com/en/docs/modelark/image-generation-api), verify support for references and instruction edits. For related sets, check whether sequential mode is available.
- [Midjourney](https://docs.midjourney.com/hc/en-us/articles/36285124473997-Omni-Reference) uses Omni Reference to bind a subject in version 7 and its Edit Model in versions 8 and 9. Its separate [style references](https://docs.midjourney.com/hc/en-us/articles/32180011136653-Style-Reference) carry medium, color or texture.
- [Qwen-Image-Edit-2511](https://huggingface.co/Qwen/Qwen-Image-Edit-2511) edits and combines reference subjects with Apache-2.0 weights. [Qwen-Image-2.1](https://huggingface.co/Qwen/Qwen-Image-2.1) adds native RGBA generation and editing under a research license.

### Animated GIFs

Reserve tiled animated GIFs for short loops, stylized micro-animations, animated look development or storyboard tests. Never deliver them as full-rate video or substitute them for a commissioned diffusion or direct 3D film.

Use 2 to 16 frames, optionally paired with stereo audio. For OpenAI Images 2.6, use 20 to 2000 ms per frame.

## Stable Diffusion

- [Stable Diffusion XL](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0) is an open checkpoint family with compatible structural and image-reference adapters. SDXL 1.0 uses CreativeML Open RAIL++-M.
- [Stable Diffusion 3.5](https://huggingface.co/stabilityai/stable-diffusion-3.5-large) is a separate family under the Stability Community License. Its official [ControlNets](https://huggingface.co/stabilityai/stable-diffusion-3.5-controlnets) provide Canny, depth and blur conditioning for 3.5 Large. They do not cover SDXL or all 3.5 variants.

## Structure and identity adapters

[ControlNet](https://huggingface.co/docs/diffusers/en/using-diffusers/controlnet) guides edges, pose or depth, and [IP-Adapter](https://huggingface.co/docs/diffusers/en/using-diffusers/ip_adapter) appearance or identity. Tune their scales separately.

## Multi-view and finishing

For [turnaround views](canon-references.md#turnaround-views), look for a multi-view model or adapter that accepts the image or geometry you have. [MV-Adapter](https://github.com/huanngzh/MV-Adapter) generates related views with compatible SDXL or SD2.1 bases, including image- and geometry-conditioned variants.

[Magnific](https://docs.magnific.com/llms.txt) exposes separate precision and creative [upscalers](editing.md#upscaling).
