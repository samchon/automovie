# Generation model choice

Choose the exact endpoint or checkpoint that will run, for the role the film needs it in.

## Candidates

<!-- @reference The [Hugging Face model list](https://huggingface.co/models) filters open models by task, such as text-to-speech or text-to-video. -->

Start with the providers and tools the user already has, then the models the [image](../image/diffusion/models.md), [video](../video/diffusion/models.md) and [audio](../audio/diffusion/models.md) pages name. Search other providers' documentation, and a model registry filtered by task, for the role.

Judge a candidate only by the schema, guide, model card and license its owner publishes for that release. A remembered limit, language count or license may belong to an earlier one.

## Requirements

Write down what the passage requires before comparing candidates. Reject a candidate that lacks a required input, output or right.

- Input roles it combines in the mode you need, with their formats, counts and sizes
- Output duration, raster, aspect ratio, frame rate, channels or sample rate
- Seeds, prompt rewriting, control strengths and masks
- Terms of the code, weights, adapters, encoders and training components, each checked separately
- Commercial use, territory, attribution and content policy
- Privacy, cost, hardware and running time

Match an adapter to its base checkpoint, version included.

Plan any conversion to the delivery format before generation.

## Trial

Give the remaining candidates the same inputs for the hardest cue the role must carry. Compare each result with the requirement before comparing price or speed.

Refer reserved choices and scope or budget changes to the user.

## Record

Record the provider, model, version, endpoint, pages read and date checked under [tools](project-context.md#tools-and-operating-constraints). Read those pages again before adopting another version.
