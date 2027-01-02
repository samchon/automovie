# Motion declarations

Return only declaration nodes and references from public functions. In shipped package code, import only `@automovie/interface`.

Design each primitive and template for every body it accepts without changing numbers.

Start with the visible action. Declare its path, orientation, target frame and named arrival. Describe the hold, release and recovery with authored curves and relative attachments. Never generate mass, balance, gravity, force or collision requirements.

Use one function when only values differ and include alternative names as search terms in its documentation.

## Source layout

Group package primitives by moved subject under `src/primitives/` and templates by activity under `src/templates/`. Place each public function and its builder-specific parameter types in a namespace. Keep production-specific declarations in the production's source.

Delegate each public builder to its own implementation. Declare reusable outcomes through public primitives and combine public primitives and public templates on one clock in a template.

Never reach another builder's private implementation, even through a helper, alias or re-export that only forwards fields.

## What a template or primitive never holds

Keep out of declarations and helpers, including in productions:

- Solvers, searches, fitting, retiming, clearance checks and contact checks
- Stores, playback readers, compiled values and callbacks
- Numbers, tables and poses specific to one body
- Local random draws, heuristics, fallbacks, default policies and execution order decisions

## Variation

Expose missing design choices as [authored parameters](variation.md).

Pass measurements from particular bodies as inputs with their sources; never use them as defaults. Never substitute a provisional value for a missing input.

## Recognize a hidden calculation

Trace every call through [permitted builders](#source-layout), helpers and nested templates. Pass authored values and references unchanged to the compiler, including out-of-range values and unresolved references; never repair, replace or drop a faulty input in a builder or helper.

Limit builders to assembling declarations, wiring references and grouping unchanged declarations, preserving order, references and each draw's identity even for independent draws with identical settings.

Perform no arithmetic or algorithms anywhere in the declaration call path, including helpers. Never derive phases, strides or delays, interpolate a target, compute inverse kinematics, infer support or sample a distribution. Leave all evaluation to general engines without motion-name branches.

When a result depends on a body, support, target or neighboring action, declare that dependency by reference so retiming propagates automatically.

Never hardcode action formulas or data in the compiler; pass action data through the declaration.

## When the compiler reports a finding

[Classify the finding](findings.md) before changing the declaration.

## When a capability is missing

If paths, cycles, constraints, channels and base motion cannot express the outcome, [request a general capability](capability.md).
