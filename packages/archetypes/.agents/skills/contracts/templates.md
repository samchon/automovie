# Archetype templates

## No hidden calculation

Adjudicate this clause strictly from actual source and all private helpers, tracing every parameter, slot, choice, variant, control, joint, coupling, site, garment piece, closure, layer, table, callback and fallback to the emitted declaration without requiring tests, runtime runs or visual checks.

Verify that templates and their helpers in `src/internal/templates/` compose only shared `@automovie/interface` declarations, public primitives and other public templates without cycles, never calling another builder's private implementation.

Identify where the template names parts, defines slots, wires symbolic relations and exposes public ports, sites, controls and bands, and name the compiler or engine owner responsible for evaluating geometry, placement, fit, mass, motion, drape and clearance.

Verify that authored inputs, slot bindings and references pass unchanged to the compiler without local domain calculations, solved placements, fit or clearance checks, local random draws, tolerances, hidden repairs or stores.

Verify declaration-level efficiency: omit inactive choices, empty optional slots and unused detail declarations without redundant authoring expansion, stating repeated structure and symmetry once.
