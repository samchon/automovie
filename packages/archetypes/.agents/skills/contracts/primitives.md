# Archetype primitives

## No hidden calculation

Trace every parameter, choice, variant, control, table, callback and fallback through the primitive's source and all private helpers to the emitted declaration.

Verify that primitives and their helpers in `src/internal/primitives/` compose only shared `@automovie/interface` declarations and other public primitives without cycles, never calling any template or another builder's private implementation.

Identify where the primitive selects, names, structures and connects declarations, and name the compiler or engine owner responsible for evaluating each symbolic expression, shape, placement, fit, mass, joint, site, garment cut or physical response.

Verify that authored inputs, expressions and references pass unchanged to the compiler without local domain calculations, numeric solving, tolerances, heuristics, fallbacks, hidden input repairs or stores.

Verify declaration-level efficiency: state shared dimensions, repetitions and symmetries once so inactive choices, omitted detail and repeated occurrences perform no redundant authoring work.
