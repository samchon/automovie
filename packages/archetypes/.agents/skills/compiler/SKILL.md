---
name: compiler
description: Plans construction dependencies and isolates reusable results across edits.
---

# Construction compiler

## Find the dependencies

Split an operation where its outputs can change independently. Declare the fields and earlier results each calculation reads. Part boundaries can mislead. Assigning one part a share of a fixed total mass can require every part's volume.

Validate references and cycles across the selected layout before evaluating it. Trace each request back to its prerequisites. Order producers before consumers and evaluate shared prerequisites once. Preserve mandatory input checks and the order of findings.

## Separate the plan from the instance

Share the dependency order across identical layouts. Bind dimensions and seed choices per instance. Capture each edit once and distinguish omitted inputs from explicit values, even when they currently resolve to the same number.

## Invalidate forward, rebuild on demand

Invalidate changed results and all their descendants, including those the current request skips. Recompute only what the next request needs.

Stage changes privately. Publish a successful read only if its starting revision still applies. A failed read or an older edit finishing late must leave the latest accepted results intact.

[Test reuse](../verification/SKILL.md) against fresh construction.
