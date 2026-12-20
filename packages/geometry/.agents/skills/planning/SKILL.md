---
name: planning
description: Orders shared calculations by declared dependencies for the packages that produce them.
---

# Dependency planning

The compiler translates active dependencies to dense ordinals and prerequisite rows for the ordering algorithm. Keep execution, diagnostics and reuse in the compiler. The ordering algorithm takes data and returns an order or findings.

## Declare

Declare a prerequisite for every ordering a result needs, including observable effects and checks that must precede it. An undeclared ordering can change.

Supply only the active branch when alternatives have different dependencies, and bind a newly reached branch with a new plan. Split and skip calculations under the root `optimization` skill.

## Query

`select(roots)` returns the requested results and their prerequisites. `affected(changed)` returns the changed results and their consumers. Both return subsequences of one deterministic order, with declaration order breaking ties among ready results.

`affected` is an upper bound. The compiler verifies actual reads, including unsuccessful lookups. Stop propagation only when the result and its findings remain equivalent for every affected reader and the reuse conditions still hold.

Report every malformed reference, then one cycle per strongly connected component with a witness path. Read declarations as data.
