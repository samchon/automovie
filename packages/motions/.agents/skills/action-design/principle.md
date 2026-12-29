# Motion declarations

Return only declaration nodes and references from public functions. In shipped package code, import only `@automovie/interface`.

Design each primitive and template for every body it accepts without changing any numbers.

Start with a path, cycle, constraint or base motion and a target. Declare the remaining joint, contact and partner requirements.

Use one function when only values differ. Include alternative names as search terms in its documentation.

## Source layout

Group package primitives by moved subject under `src/primitives/` and templates by activity under `src/templates/`. Put each public function and its builder-specific parameter types in a namespace.

Keep production-specific declarations in the production's source.

## What a template or primitive never holds

Keep the following out of declarations and helpers, including in productions.

- Solvers, searches, fitting, retiming, clearance checks and contact checks
- Stores, playback readers, compiled values and callbacks
- Numbers, tables and poses specific to one body
- Local random draws, heuristics, fallbacks, default policies and execution order decisions

## Variation

Expose missing design choices as [authored parameters](variation.md).

Pass measurements from particular bodies as inputs with their sources. Never use them as defaults.

Never substitute a provisional value for a missing law or coefficient.

## Recognize a hidden calculation

Trace every call, including helpers and nested templates. Pass authored values and references unchanged. Never perform arithmetic or run an algorithm anywhere in the call path, even on authored inputs.

When the result depends on a body, support, target or neighboring action, declare that relationship. For example, refer to a landing by its named instant so a reaction follows it after retiming.

Remove the entire local calculation. Never hardcode an action's formulas or data in the compiler. Pass action data through the declaration.

## When the compiler reports a finding

[Classify the finding](findings.md) before changing the declaration.

## When a capability is missing

If paths, cycles, constraints, channels and base motion cannot express the outcome, [request a general capability](capability.md).
