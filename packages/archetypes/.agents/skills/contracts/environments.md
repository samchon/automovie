# Environment declarations

## Environment compiler boundary

An environment declaration returns layout data only. The Environment compiler computes placement, passages, support and shared environment results; the declaration and its helpers keep no `use` callback, layout solver, cache or check.

## No hidden calculation

No helper on the call path is an old calculation moved into a compiler or internal folder, or renamed to hide one. Every compiler-owned path reached from the declaration is a genuine compiler service.
