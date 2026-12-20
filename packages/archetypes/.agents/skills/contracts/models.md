# Archetype models

## Model compiler boundary

Check the need for the model, its variants and each control against the intended use. The [family](../construction/family.md) declares those choices through the SDK. The compiler resolves dimensions, assembles the model and computes physical properties, fit and site frames.

## No hidden calculation

Apply the [ownership test](../construction/principle.md#recognize-a-bypass) to every helper. Reject a wrapper that returns a precomputed result under a declaration name.

## Feature promise test

Each source function's feature promise is checked by a valid test through the public SDK: the test verifies the model the function promises, the options and sizes that change it, refusal of impossible dimensions with their reason, and the applicable shared model laws: closed surface, mass, joint limits and sites. The test checks the public behavior, not the declaration's copied values, an old implementation's output, or an internal calculation.
