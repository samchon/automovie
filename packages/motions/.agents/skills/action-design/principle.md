# Motion declarations

A primitive declares goals, contacts, paths, cycles, constraints, freedoms and timing dependencies. A template composes declarations on a shared clock. The compiler combines them and tracks dependencies so it can reuse results. The engine solves only what the declared motion leaves open.

- Words whose statements differ only by values are one function. The other words stay in its documentation as search terms.
- Expose a missing design choice as an authored parameter. A value that a study found for some bodies is an input with its source, never a default. Never substitute a provisional value for a missing law or coefficient.

## What a template or primitive never holds

- A solve, search, fit, retiming, clearance or contact check
- A store, playback reader, compiled value or callback
- A number, table or pose that fits only one body
- A local draw, heuristic, fallback, default policy or decision about execution order

## Recognize a hidden calculation

Trace every call from the primitive or template, including helpers and nested templates. Pass authored values and references through unchanged. Never perform arithmetic or run an algorithm anywhere in that call path, even on authored inputs.

For example, start a reaction at the landing moment of another action. Computing that second from a step count and duration would lose the dependency when the action is retimed.

When changing the body, support, target or neighboring action can change the result, declare the relationship instead. Delete a hidden calculation whole, and never move one action's formula or data into the compiler.

## When the compiler reports a finding

Take the first case that applies:

1. The declaration misstates the intended outcome. Correct the value, reference or relationship that the finding names.
2. The body, support or target makes the outcome impossible. Keep the nearest motion with its finding, or choose another outcome.
3. The declaration is correct and its outcome is possible. The compiler lacks a general [capability](#when-a-capability-is-missing).

Never widen a tolerance or shorten a contact beyond the intended outcome to remove a finding.

## When a capability is missing

Nothing is missing where a path, cycle, constraint, channel or base motion with a target laid on it gives the picture, such as the path and wing beat of a flight. Declare that.

Never calculate in a declaration what the compiler cannot do yet, not even for a time. State the missing capability to the compiler owner:

1. Describe the outcome by frames, constraints, contacts, paths, time and dependencies, with the action's data as input. Name no action and no body part.
2. Attach the declaration that needs it, and a second one for another action on another kind of body. If no second one exists, the description still fits one action, so widen it.
3. Accept the capability when a third declaration, written after it, plays without a change of the compiler.
