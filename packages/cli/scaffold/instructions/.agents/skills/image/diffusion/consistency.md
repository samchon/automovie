# Consistency

Carry the subject's identity across new views, lighting and poses. Use accepted canon references as the source of identity.

## Words

Repeat each subject's defining appearance from its record in every prompt.

## References

Supply separate canon images with [roles](prompting.md#input-images). Supplement missing angles with accepted views alongside canon. Bind each figure to its own references.

Use a related-set mode for a planned family of views where supported. Compare the same landmarks across outputs. If a face, prop or wardrobe changes between angles, fix the assigned input or restore an accepted reference.

## Adapters

Match the adapter's strength, masks and identity or style controls to their roles. Bind each subject to its own region where supported. Check component terms under [models](models.md#structure-and-identity-adapters).

## Character LoRA

Consider a LoRA when supported reference conditioning repeatedly loses a recurring character's identity. Match it to the base checkpoint and train it on frozen canon references and accepted images. Include varied poses, angles, light and shot size.

The checkpoint's training guide owns resolution, captions, trigger tokens and regularization. Compare samples for identity and variation, and stop before they merely copy the training images.

Freeze the trained weights with a record of their training images, as an accepted image is frozen.
