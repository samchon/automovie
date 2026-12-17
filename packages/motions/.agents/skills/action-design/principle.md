# The compiler computes all motion

Every motion goes through the compiler and the primitives, without exception. The compiler can share, order, skip and reuse only the work it can see.

## Owners

| Owner | Role |
| --- | --- |
| Template | Only combines primitives to state what happens |
| Primitive | Only declares goals, contacts, constraints, freedoms, clocks and effects |
| Compiler and its services | Alone plan, solve, share, certify and play the motion |
| `@automovie/core` | Supplies the mathematics that knows no action |

An action's own physical or artistic data, such as a measured stroke duration or the shape of a gesture, stays with the action. Pass it to the compiler as values.

## What a template or primitive never holds

- A solver or inverse kinematics
- A search or a fit
- Retiming
- A clearance or contact check
- Settlement with another action
- A cache
- A playback reader
- A callback or a finished result that hides any of these from the compiler

A helper belongs to the template or primitive that calls it. Moving a calculation into a helper under `internal` leaves it forbidden.

## Recognize a hidden calculation

Take each value and each function that the code gives the compiler. Ask whether it would have to be computed again if the body, the scene or a neighbouring action changed.

If so, it is a hidden calculation. Declare the goal or the reference it was computed from, and let the compiler compute it.

If not, it is a declaration. Parameters, the action's own data, arithmetic on these two alone, and references to a body, prop, site or instant all pass.

## When a capability is missing

Add one general service to the compiler or one general primitive that serves every action with the same need. Give it the action's data as input. Never add a version, branch or option for one action, and never compute the result in the action instead.

In a production, leave the installed package unchanged. Send the package owner the smallest declaration that fails, with its findings.
