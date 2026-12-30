# Motion declarations

Return only declaration nodes and references from public functions. In shipped package code, import only `@automovie/interface`.

Design each primitive and template for every body it accepts without changing any numbers.

Start with a path, cycle, constraint or base motion and a target. Declare the remaining joint, contact and partner requirements.

Use one function when only values differ. Include alternative names as search terms in its documentation.

## Source layout

Group package primitives by moved subject under `src/primitives/` and templates by activity under `src/templates/`. Put each public function and its builder-specific parameter types in a namespace.

Keep production-specific declarations in the production's source.

Delegate each public builder to its own implementation. Declare reusable outcomes through public primitives. Combine public primitives and public templates on one clock in a template. Never reach another builder's private implementation, even through a helper, alias or re-export that only forwards fields.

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

Trace every call through [permitted builders](#source-layout), helpers and nested templates. Pass authored values and references unchanged to the compiler, including out-of-range values and unresolved references. Never repair, replace or drop a faulty input in a builder or helper.

Limit builders to assembling declarations, wiring references and grouping unchanged declarations. Preserve order, references and the identity of each draw, even for independent draws with identical settings.

Never perform arithmetic or run an algorithm anywhere in the declaration call path, even on authored inputs. Leave scheduling, retiming and pose solving to Kinematics and physical response to Physics. Never compute a delay, infer support or sample a target or distribution in a builder.

When the result depends on a body, support, target or neighboring action, declare that relationship. For example, refer to a landing by its named instant so a reaction follows it after retiming.

Remove the entire local calculation. Never hardcode an action's formulas or data in the compiler. Pass action data through the declaration.

## When the compiler reports a finding

[Classify the finding](findings.md) before changing the declaration.

## When a capability is missing

If paths, cycles, constraints, channels and base motion cannot express the outcome, [request a general capability](capability.md).
