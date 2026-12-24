# Generation model choice

Choose the exact endpoint or checkpoint that will run, for the role the film needs it in.

<!-- @reference The [Hugging Face model list](https://huggingface.co/models) filters open models by task, such as text-to-speech or text-to-video. -->

1. Write down what the passage requires:
   - input roles combined in the mode you need, with their formats, counts and sizes
   - output duration, raster, frame rate, channels or sample rate
   - seeds, prompt rewriting, control strengths and masks
   - terms of the code, weights, adapters, encoders and training components, each checked separately
   - commercial use, territory, attribution and content policy
   - privacy, cost, hardware and running time
2. Start with the providers and tools the user already has, then the models the image, video or audio model page names, then a model registry filtered by task.
3. Judge each candidate only by the schema, guide, model card and license its owner publishes for that release, because a remembered limit or license may belong to an earlier one. Match an adapter to its base checkpoint, version included.
4. Give the remaining candidates the same inputs for the hardest cue the role must carry, and compare results before price or speed.
5. Refer reserved choices and scope or budget changes to the user.
6. Record the provider, model, version, endpoint, pages read and date checked in [project context](project-context.md#what-to-record). Read those pages again before adopting another version.
