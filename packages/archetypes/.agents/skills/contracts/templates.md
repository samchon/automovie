# Archetype templates

## No hidden calculation

Trace every parameter, slot, choice, variant, control, joint, coupling, site, garment piece, closure, layer, table, callback and fallback through the template's source and all private helpers to the emitted declaration.

Verify that templates and their helpers in `src/internal/templates/` import only `@automovie/interface` and relative declaration modules, compose only shared `@automovie/interface` declarations, public primitives and other public templates without cycles, and never call another builder's private implementation.

Identify where the template names parts, defines slots, wires symbolic relations and exposes public ports, sites, controls and bands, and name the compiler or engine owner responsible for evaluating geometry, placement, fit, joint ranges, attachment frames, garment cuts and separately requested clearance.

Verify the pure-animator declaration boundary: leave animation timing and paths to Motions and Kinematics, and never require mass, density, volume, inertia, center of mass, gravity, equilibrium, friction, cloth-settling simulation or automatic collision response to construct, dress or pose a template.

Verify that authored inputs, slot bindings and references pass unchanged to the compiler without subject-specific hardcoding, local domain calculations, solved placements, fit or clearance checks, local random draws, tolerances, hidden repairs or stores.

Verify declaration-level efficiency: omit inactive choices, empty optional slots and unused detail declarations without redundant authoring expansion, stating repeated structure and symmetry once.
