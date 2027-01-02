# Archetype primitives

## No hidden calculation

Trace every parameter, choice, variant, control, table, callback and fallback through the primitive's source and all private helpers to the emitted declaration.

Verify that primitives and their helpers in `src/internal/primitives/` import only `@automovie/interface` and relative declaration modules, compose only shared `@automovie/interface` declarations and other public primitives without cycles, and never call any template or another builder's private implementation.

Identify where the primitive selects, names, structures and connects declarations, and name the compiler or engine owner responsible for evaluating each symbolic expression, shape, placement, fit, joint range, port, attachment site or garment cut.

Verify the pure-animator declaration boundary: declare reusable forms, local frames, joints, couplings, ports, attachment sites and garment cuts without authoring animation timing, sampled paths, motion solvers or real-world physics requirements such as gravity, mass, density, volume, inertia, center of mass, equilibrium, friction, stiffness or automatic collision rules to pose or drive a part.

Verify that authored inputs, expressions and references pass unchanged to the compiler without subject-specific hardcoding, local domain calculations, numeric solving, tolerances, heuristics, fallbacks, hidden input repairs or stores.

Verify declaration-level efficiency: state shared dimensions, repetitions and symmetries once so inactive choices, omitted detail and repeated occurrences perform no redundant authoring work.
