---
name: planning
description: Orders shared calculations by declared dependencies for the packages that produce them.
---

# Dependency planning

A caller translates its active dependencies to dense ordinals and prerequisite rows for the ordering algorithm. The caller keeps execution and diagnostics. Reuse stays with `@automovie/compiler`, which tracks its own dependencies and calls no ordering plan here. The ordering algorithm takes data and returns an order or findings.

## Declare

Declare a prerequisite for every ordering a result needs, including observable effects and checks that must precede it. An undeclared ordering can change.

Supply only the active branch when alternatives have different dependencies, and bind a newly reached branch with a new plan. Split and skip calculations under [demand](../../../../../.agents/skills/optimization/work.md#demand).

## Query

`select(roots)` returns the requested results and their prerequisites. `affected(changed)` returns the changed results and their consumers. Both return subsequences of one deterministic order, with declaration order breaking ties among ready results.

`affected` is an upper bound. The caller verifies actual reads, including unsuccessful lookups. Stop propagation under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Report every malformed reference, then one cycle per strongly connected component with a witness path. Read declarations as data.
