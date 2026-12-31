# Primitives and templates

## Write a primitive

Declare one reusable part, shape, expression, frame, material input, contact, coupling, connection or cloth piece without naming a subject. Reuse an existing primitive when only values differ.

Publish a reusable building block as a public primitive whenever two unrelated templates need it and its inputs can be stated without naming either.

## Write a template

Declare any parameterized composition as a template, including reusable structural or kinematic relations, garments and subject-specific generators. Define [slots](slots.md) for caller-supplied parts and let authors override each parameter without copying the template.

Compose only shared interface declarations, public primitives and other public templates without import cycles so a production can reproduce or customize the result directly.

Give each input and public control an observable effect. Split the inputs of two forms if one ignores a size of the other.

Keep concrete scene instances in the production, assembled through templates or directly from public primitives.
