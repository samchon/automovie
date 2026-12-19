# Environment declarations

## Environment compiler boundary

An environment declaration returns layout data only. The Environment compiler computes placement, passages, support and shared environment results; the declaration and its helpers keep no `use` callback, layout solver, cache or check.

## No hidden calculation

No helper on the call path is an old calculation moved into a compiler or internal folder, or renamed to hide one. Every compiler-owned path reached from the declaration is a genuine compiler service.

## Feature promise test

Each source function's feature promise is checked by a valid test through the public SDK: the test verifies the environment layout the function promises, the options and dimensions that change it, refusal of impossible declarations with their reason, and the applicable shared environment laws: admission, placement, passages, support and clearance. The test checks the public behavior, not the declaration's copied values, an old implementation's output, or an internal calculation.
