# Image models

Follow [model choice](../production/model-choice.md). Before planning requests, check the endpoint's published input roles, reference limits, masks, controls, output sizes, alpha support, rewriting and seed behavior. Check controls and licenses separately for hosted endpoints and downloadable weights.

## Reference generation and instruction edits

| Need | Look for |
| --- | --- |
| Consistent subject | Subject references and per-request limit |
| Consistent look | A style reference apart from the subject reference |
| A change in one place | A mask, box or markup. Check whether it confines the edit or only guides it |
| A related set | A mode that generates the set in one request |
| Transparency | An alpha output |

- For [OpenAI GPT Image](https://developers.openai.com/api/docs/guides/image-generation), select generation or editing. Submit the intended base image first for masked or marked edits. Inspect preserved areas because a mask only guides generation. Apply [animated GIF limits](#animated-gifs).
- For [Gemini](https://aistudio.google.com/docs/image-generation), keep track of references and edits across turns. Preserve SynthID.
- For [FLUX](https://docs.bfl.ml/flux_3/flux3_image_overview.md), verify reference order and [bounding box](https://docs.bfl.ml/flux_3/flux3_image_bounding_boxes.md) controls. Check the [Klein](https://docs.bfl.ml/flux_3/flux3_image_klein.md) license and prompt upsampling separately.
- For [Seedream](https://docs.byteplus.com/en/docs/modelark/image-generation-api), verify support for references and instruction edits. For related sets, check whether sequential mode is available.
- For [Midjourney](https://docs.midjourney.com/hc/en-us/articles/36285124473997-Omni-Reference), match Omni Reference or Edit Model to the version. Use separate [style references](https://docs.midjourney.com/hc/en-us/articles/32180011136653-Style-Reference) for medium, color or texture.
- For [Qwen-Image-Edit](https://huggingface.co/Qwen/Qwen-Image-Edit-2511), check reference composition and Apache-2.0 terms. Verify RGBA support and research restrictions separately for [Qwen-Image-2.1](https://huggingface.co/Qwen/Qwen-Image-2.1).

Version and feature claims in these lists are unverified until checked against the linked provider documentation.

### Animated GIFs

Reserve tiled animated GIFs for short loops, stylized micro-animations, animated look development or storyboard tests. Use 2 to 16 frames, optionally paired with stereo audio. For OpenAI Images 2.6, use 20 to 2000 ms per frame.

Never deliver them as full-rate video or substitute them for a commissioned diffusion or direct 3D film.

## Stable Diffusion

- For [SDXL](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0), confirm adapter compatibility and CreativeML Open RAIL++-M terms.
- For [Stable Diffusion 3.5](https://huggingface.co/stabilityai/stable-diffusion-3.5-large), check the Stability Community License. Use the [Canny, depth or blur controls](https://huggingface.co/stabilityai/stable-diffusion-3.5-controlnets) for Large only with matching weights.

## Structure and identity adapters

Use [ControlNet](https://huggingface.co/docs/diffusers/en/using-diffusers/controlnet) for edges, pose or depth and [IP-Adapter](https://huggingface.co/docs/diffusers/en/using-diffusers/ip_adapter) for appearance or identity. Tune their scales separately.

## Multi-view and finishing

For [turnaround views](canon-references.md#turnaround-views), match a multi-view model or adapter to the available image or geometry. Check [MV-Adapter](https://github.com/huanngzh/MV-Adapter) for compatible SDXL or SD2.1 bases.

For [upscaling](editing.md#upscaling) with [Magnific](https://docs.magnific.com/llms.txt), distinguish precision and creative modes.
