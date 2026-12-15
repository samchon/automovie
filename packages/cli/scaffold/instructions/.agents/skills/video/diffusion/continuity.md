# Continuity

## Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

When the endpoint accepts the hint and a continuation clip together, pass the accepted take's ending and count it toward the input limit. Otherwise use a starting frame if supported.

For a starting frame, choose one before drift begins. Record the frame, pose and state at the join. Prefer lossless or high-bit-depth input when available.

If neither method preserves the hint, plan a cut that preserves the beat. Refer a required unbroken shot to the model or scope owner.

## Across the film

Reuse canon references and the [shared description](prompts.md#shared-description) until a scripted change. Record exposed seeds under [media records](../../production/media-records.md#records). Check identity, light, color and motion across requests.

Bind recurring character references as elements where supported. Check photorealism restrictions. A compatible [checkpoint](models.md#layout-and-structural-control) may use a [LoRA](../../image/diffusion/consistency.md#character-lora) trained on accepted frames. Preserve voice under [generated sound](../../audio/generated-sound.md).

## Seams

[Compare](../../visual-debugging/comparison.md) consecutive frames on both sides of every join. Use [partial repair](finishing.md#partial-repair) when the endpoint can isolate the flaw. Recheck both sides after repair.
