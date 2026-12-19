# Motion primitives

## Motion compiler boundary

A primitive returns only the declaration types that [Write a primitive](../action-design/primitives.md) states and declares only the outcomes [The compiler computes all motion](../action-design/principle.md#owners) allows. The Motion compiler and its services compute every calculation its call path needs.

## No hidden calculation

No helper on the call path is an old calculation moved into a compiler or internal folder, or renamed to hide one. Every compiler-owned path reached from the primitive is a genuine compiler service.

## Feature promise test

Each source function's feature promise is checked by a valid test through the public SDK: the test verifies the outcome the function declares, every input or option that changes its result as stated, other bodies and props where applicable, refusal of impossible inputs with their reason, and the applicable shared motion laws: joint limits, clearance, continuity and determinism. The test checks the public behavior, not the declaration's copied values, an old implementation's output, or an internal calculation.
