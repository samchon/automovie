# Consistency

Use accepted canon references across changes of view, light and pose.

## Words

Repeat each subject's defining appearance from its record in every prompt.

## References

Give separate canon images their [input roles](prompting.md#input-images). Supplement missing angles with accepted views.

Generate related views as a set when supported. Compare landmarks across outputs. If a face, prop or wardrobe drifts, correct the input assignment or restore an accepted reference.

## Adapters

Match the adapter's strength, masks and identity or style controls to their roles. Bind each subject to its own region where supported. Check component terms under [models](models.md#structure-and-identity-adapters).

## Character LoRA

Consider a compatible LoRA when references repeatedly fail to preserve a recurring character. Train on frozen canon and accepted images across poses, angles, lighting and shot sizes.

The checkpoint's training guide owns resolution, captions, trigger tokens and regularization. Compare samples for identity and variation, and stop before they merely copy the training images.

Freeze the accepted weights and record the training images.
