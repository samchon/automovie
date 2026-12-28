# Motion declarations

Return only declaration nodes and references from every public function. In shipped package source, import only `@automovie/interface`, which owns the authoring types.

A primitive declares goals, contacts, paths, cycles, constraints, freedoms and timing dependencies. A template composes primitives, other templates or both on a shared clock. Write each for every body it accepts without changing a number.

Start with a path, cycle, constraint or base motion with a target. A flight needs only a wing beat on a path. The compiler combines declarations and tracks dependencies for reuse. Leave only the remaining joint, contact and partner requirements to the engine.

- Use one function for declarations that differ only in values. Keep the other names as search terms in its documentation.
- Expose a missing design choice as an authored parameter. A value that a study found for some bodies is an input with its source, never a default. Never substitute a provisional value for a missing law or coefficient.

## What a template or primitive never holds

- A solve, search, fit, retiming, clearance or contact check
- A store, playback reader, compiled value or callback
- A number, table or pose that fits only one body
- A local draw, heuristic, fallback, default policy or decision about execution order

## Variation

Vary a performance through one of three routes: an authored parameter for an act-specific choice such as strike height, stride, turning point or tempo, a number typed `AutoMovieMotionWhen` or `IAutoMovieStagingNumber` that accepts a draw or table, or a `manner` over the body naming the act by its id or omitting `of` for all acts of the body.

- Express characterization and variation through a `manner` with its `seed`, the `values` that tables read and its `shift`. Add no `seed`, skill or style parameter that a `manner` already says, and add no named style branch.
- Treat skill level, age, fatigue and haste as sets of authored numbers for one act, feeding tabled timings or body-relative shares through `manner.values`. Never introduce a general skill scalar.
- Draw a habit with `per: "body"` and chance with `per: "occurrence"`. Draw a moment about its planned instant so chance does not accumulate across later moments.
- State only the law, mean, spread and bound in a declaration, and leave drawing to the engine. Without a `seed`, nothing is drawn and the mean plays.
- Expect no added wish from a `manner`: required contacts and goals still hold, and the compiler reports each shift against the declared statement with the `manner` as cause.

## Recognize a hidden calculation

Trace every call from the primitive or template, including helpers and nested templates. Pass authored values and references through unchanged. Never perform arithmetic or run an algorithm anywhere in that call path, even on authored inputs.

For example, start a reaction at the landing moment of another action. Computing that second from a step count and duration would lose the dependency when the action is retimed.

When changing the body, support, target or neighboring action can change the result, declare the relationship instead. Delete a hidden calculation whole, and never move one action's formula or data into the compiler.

## When the compiler reports a finding

Use the first applicable case.

1. The declaration misstates the intended outcome. Correct the value, reference or relationship that the finding names.
2. The body, support or target makes the outcome impossible. Keep the nearest motion with its finding, or choose another outcome.
3. The declaration is correct and its outcome is possible. The compiler lacks a general [capability](#when-a-capability-is-missing).

Never widen a tolerance or shorten a contact beyond the intended outcome to remove a finding.

## When a capability is missing

If a declared path, cycle, constraint, channel or base motion cannot show the outcome, report the missing capability to the compiler owner. Keep the intended declaration even while a case fails. The compiler plays the nearest motion and reports what it misses.

Never work around an engine defect in a motion or its helpers, even temporarily. This holds here and in productions. Never add a branch, feature, type or option for one motion to `@automovie/interface`, `@automovie/compiler`, `@automovie/kinematics` or any other engine package.

1. Describe the outcome by frames, constraints, contacts, paths, time and dependencies, with the action's data as input. Name no action and no body part.
2. Attach the declaration and another for a different action on a different kind of body. If no second example exists, generalize the description.
3. Accept the capability only when a third declaration written afterward plays without compiler changes.
