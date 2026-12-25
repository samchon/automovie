# Generation model choice

<!-- @reference The [Hugging Face model list](https://huggingface.co/models) filters open models by task, such as text-to-speech or text-to-video. -->

Choose the exact endpoint or checkpoint for each role:

1. List passage requirements and any format conversion: combined input roles (formats, counts, sizes); output duration, raster, aspect, frame rate, channels or sample rate; seeds, rewriting, control strengths and masks; separate terms for code, weights, adapters, encoders and training data; commercial, territory, attribution and content policy limits; privacy, cost, hardware and runtime.
2. Check the user's existing providers and tools first, then the image, video or audio model pages, then provider docs and task-filtered model registries.
3. Judge candidates solely from the current release's published schema, guide, model card and license; reject any missing a required input, output or right, and match adapters to exact base checkpoint versions.
4. Test remaining candidates on identical inputs for the hardest cue and rank by requirement fit before price or speed.
5. Refer reserved choices and scope or budget changes to the user.
6. Record provider, model, version, endpoint, pages read and check date in [project context](project-context.md#what-to-record), and re-read before changing versions.
