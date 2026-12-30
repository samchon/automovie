# Primitives and templates

## Write a primitive

Declare one reusable part, shape, connection or contact without naming a subject. Reuse the existing primitive when only values differ.

Publish it independently once two unrelated families use it and you can explain its inputs without naming either.

## Write a template

Name each template for the relation it declares between parts. Define [slots](slots.md) for parts the caller can supply. Never use a selector such as `kind` to switch between unrelated bodies.

Compose public primitives and templates so a production can reproduce the result. Nest templates to any depth without creating an import cycle.

Give each input and public control an observable effect, such as a change to a size, limit, outcome or joint motion. Split the inputs of two forms if one ignores a size of the other.

## Write a preset

Use no template for [garments](../garments/composition.md) or [subjects without a matching relation](files.md). For other subjects, give each its own preset even when they share a template.

In a preset, supply only values the template accepts and cite their sources. Let authors override each value without copying the preset.

If a subject needs a different part, limit or relation beyond those inputs, use another matching template if available. Otherwise declare the subject directly.
