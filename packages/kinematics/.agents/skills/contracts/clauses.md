# Kinematics services

## No subject knowledge

The entire call path, with every helper, type, table, branch, constant and name, knows no action, body, body part or kind of object. The same unchanged code serves a person, a horse and a machine. It works on joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. Name the inputs that decide the result and where each comes from: the rig, the declaration or the scene.

Code that grows with the number of motions, bodies or kinds of object shows a wrong design. The work is complete only when a declaration written after it plays on the unchanged code, under the [generality test](../compiler/declarations.md#test-a-pass-for-generality).

Delete a part that breaks this clause whole and write it new, whatever its size, users, tests or cost. Never move the data of an action into a pass instead.

## Named method

When the service computes a numerical, geometric, kinematic, scheduling or optimization result, name the published method and the [work](../../../../../.agents/skills/development/foreign-source.md#method) it comes from. When the service only indexes, locates, orders, cuts, formats or wires existing data without such a calculation, state its exact deterministic rule instead.

For every constant, tolerance and limit in the call path, state its origin, its unit and the scales it holds for. Derive every solver, stop and check tolerance from the declared staging or statement [tolerance](../solving/tolerances.md), with no fixed meter margin tied to one body size, and add no key, round or finding for a miss within that tolerance. State what the function returns when an iteration, split or search limit ends its work.

## Statelessness, least work and findings

Keep every call stateless across requests, with no module-level mutable cache or `WeakMap`, under [Store a result](../../../../../.agents/skills/optimization/reuse.md#decide). Import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and import no `@automovie/human`, `three` or `node:` module.

Do only the work the request requires under [Choose the work](../../../../../.agents/skills/optimization/work.md#method): derive keys, splits and checks from the motion and its tolerance rather than an output frame rate, prune unaffected bodies or intervals before solving, and run no solve, search or integration inside a prepared playback reader. Keep results, ties and findings deterministic and independent of hash or completion order.

Isolate declaration faults to the statement or entry that holds them so the rest compiles, and report every dropped, clipped, clamped or unresolved part as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

Trace authored clocks, active constraints, forward kinematics and prepared reads. Delegate physical laws to Physics. Check knots, intervening extrema and both sides of activation, impact and release, including one-sided rates. Preserve the required [balance checks](../solving/tolerances.md#hold-balance). Distinguish a met target, the nearest attainable pose, a proven conflict and an undecided search. Count the spans, groups and solver starts affected by changing a single target.

## Promise on unrelated rigs

Test the promise through the exported service function or full staging compilation on unrelated rigs, or on unrelated shapes, sizes and axes when the function reads no rig. Name the tests and what they vary, including scale and orientation changes when geometry or tolerances apply. For each result without a value, show why there is nothing to give.
