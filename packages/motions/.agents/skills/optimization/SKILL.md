---
name: optimization
description: Chooses motion methods and reduces preparation and sampling to the work each result needs.
---

# Motion optimization

## Use the known future

A film fixes its targets, contacts and clocks before playback. Settle each event first and [solve backward from it](solving.md). Leave to playback only what depends on the requested time or a live input.

## Remove work in order

Take the earliest step that produces the required result.

1. Skip a result that no requested output, required effect or check uses. [Trace demand](../compiler/execution.md)
2. Reuse a result whose inputs and conditions are all exactly equal. [Share or retain it](../compiler/reuse.md)
3. Evaluate a closed form.
4. Solve only the remaining freedoms at the [decisive poses](solving.md#reduce-the-search) and [fit the path](paths.md) between them.
5. [Simulate](paths.md#prepare-playback) only what remains.

[Measure the full cost](../verification/SKILL.md#measure-the-whole-performance) at unchanged quality.

## Start from an existing method

Before writing a solver, bound or search, look for one in this SDK, then in open-source code whose license permits the use. Read its implementation and tests as well as its description.

List the conditions the method relies on, such as a fixed topology, a straight path or joints without limits. Check each one against the action. Where one fails, restrict the method to inputs that meet it, or change the method there and test the change. Port the tests of the behavior you keep.

Replace the method only after a counterexample that meets its conditions disproves it. Keep that counterexample as a test.

## Prepare by input

Compute each value once, at the first stage that has all its inputs, and only after a requested output demands it. Classify fields separately. A moving prop can have fixed dimensions and a fixed local grip.

Capture the immutable results and return a function of the remaining inputs. Apply the same split inside helpers.

| Inputs available | Work to finish once |
| --- | --- |
| Definition | [Compile dependencies and binding stages](../compiler/declarations.md) |
| Rig and geometry | Bind joint axes, reach limits and collision shapes |
| Entry, target and schedule | Solve decisive poses and fit the path |
| Active interval | Select tracks and prepare invariant terms |
| Sample time | Evaluate requested channels and their dependencies |

Reuse a segment lookup only within its validity interval. A direct seek must give the same answer without it.
