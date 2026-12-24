# Generation model choice

Choose the exact endpoint or checkpoint that will run, for the role the film needs it in.

<!-- @reference The [Hugging Face model list](https://huggingface.co/models) filters open models by task, such as text-to-speech or text-to-video. -->

1. Write down what the passage requires. Plan any conversion to the delivery format too.
   - Input roles combined in the mode you need, with their formats, counts and sizes
   - Output duration, raster, aspect ratio, frame rate, channels or sample rate
   - Seeds, prompt rewriting, control strengths and masks
   - Terms of the code, weights, adapters, encoders and training components, each checked separately
   - Commercial use, territory, attribution and content policy
   - Privacy, cost, hardware and running time
2. Start with the providers and tools the user already has, then the models the image, video or audio model page names, then other providers' documentation and a model registry filtered by task.
3. Judge each candidate only by the schema, guide, model card and license its owner publishes for that release, because a remembered limit, language count or license may belong to an earlier one. Reject one that lacks a required input, output or right. Match an adapter to its base checkpoint, version included.
4. Give the remaining candidates the same inputs for the hardest cue the role must carry. Compare each result with the requirement before price or speed.
5. Refer reserved choices and scope or budget changes to the user.
6. Record the provider, model, version, endpoint, pages read and date checked in [project context](project-context.md#what-to-record). Read those pages again before adopting another version.
