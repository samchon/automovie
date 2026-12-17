---
name: optimization
description: Chooses calculation methods and limits each to the work its result needs.
---

# Optimization

## Remove work in order

Take the earliest step that produces the required result.

1. Skip a result that no requested output, required effect or check uses.
2. Reuse a result whose inputs and conditions are all exactly equal.
3. Evaluate a closed form.
4. Solve only the freedoms a closed form leaves open.
5. Simulate only a response that kinematic motion cannot show, and only over its active interval.

Tune arithmetic only after these steps.

## Prepare by input

Compute each value once, at the first stage that has all its inputs, and only for a consumer that uses it. Classify fields separately. A moving prop can have fixed dimensions and a fixed local grip.

Capture the immutable results and return a function of the remaining inputs. Apply the same split inside helpers.

## Open source first

Before writing or optimizing a numerical, geometric, physical or motion algorithm, such as a solver, bound or search, find a proven method in open-source code or a paper. Read the code down to its solver and core architecture, together with its tests. Invent no solver or heuristic.

List the conditions the method relies on, such as a fixed topology, a straight path or joints without limits. Check each one against the inputs. Where one fails, restrict the method to inputs that meet it, or change the method there and test the change.

When a method fits, replace the project's own implementation whole and delete the old path. Existing code has no priority. Keep no wrapper, switch or fallback. Leave installed packages unchanged.

Port only the scope the callers use, and test the cases of the upstream tests that this scope admits. Stop at the precision the result needs. Use numerical approximations, matrices computed during preparation, linear or quadratic programming and smooth interpolation when they keep the required visual and physical quality.

### Licenses

Learn principles from any open source and implement them yourself. Port or translate code only under MIT, BSD, Apache-2.0, zlib, ISC, Boost or CC0, or from the public domain. Keep the required notice and an upstream citation beside the port.

Take no code, test, table, constant or asset that its license does not allow. Do not rely on a project's license label when the project is built on restricted data.

## Interpolation tables

Use a precomputed interpolation table only when no other optimization works. Keep three parts in the same package:

- the source calculation;
- a program that builds the table from the source calculation;
- a function that interpolates the table.

The owner chooses whether the source function stays internal, is exported with an `@internal` tag or is exported with documentation.

State the table's range. Test the interpolation error against the source calculation between the table's points.

A table of measured values has no source calculation. State its citation, its population or conditions, and its range instead. A table with neither a source calculation nor a citation is hardcoding.

## Correctness

Claim a property over an interval only from a bound over that whole interval. Samples can disprove the property but cannot prove it. When a bound fails, tighten it or run a full check.

Bound every search. Prune a candidate only when a bound excludes success or proves that the candidate cannot win under the tie rule. Compare the search with exhaustive small cases, including ties.

Accept a solution only when its own measured residual meets the stated limit. A bracket around a sign change can enclose a jump instead of a root.

Refuse an unresolved result with an explicit status instead of returning the end of its searched range. Distinguish an exhausted search from proven impossibility.

## Measure the full cost

Add an optimization only for a consumer whose cost you measured. Measure that cost again after the change.

- Match the inputs, requested outputs, quality, tolerances, load and environment. Interleave cold and repeated runs.
- Include planning, validation, copying, publication and any work moved to another stage.
- Report latency, variability, operation counts, peak memory and retained data separately for successes, refusals and timeouts.

Keep the direct calculation where planning or reuse costs more than it saves.

Limit each claim to the measured workload. A cheaper operation establishes only a local saving.
