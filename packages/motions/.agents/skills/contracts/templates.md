# Motion templates

## Primitive composition

A template combines primitives only, following [Write a template](../action-design/templates.md) and [Combine movements](../action-design/composition.md).

## No hidden calculation

No helper on the call path is an old calculation moved into a compiler or internal folder, or renamed to hide one. Every compiler-owned path reached from the template is a genuine compiler service.

## Feature promise test

Every template has a valid test through the public SDK that checks its combination: the order of its steps, continuity between steps, the whole promise, and that the author's options produce genuinely different results. The test checks the public behavior without repeating what its primitives' tests already cover, copying declaration values, comparing old output, or testing an internal calculation.
