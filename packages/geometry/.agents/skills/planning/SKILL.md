---
name: planning
description: Orders shared calculations by declared dependencies for the packages that produce them.
---

# Dependency planning

A caller translates its active dependencies to dense ordinals and prerequisite rows for the ordering algorithm, and keeps execution and diagnostics. The ordering algorithm takes data and returns an order or findings. Keep reuse in `@automovie/compiler`, which tracks its own dependencies.

Declare a prerequisite for every ordering a result needs, including observable effects and checks that must precede it.

Supply only the active branch when alternatives have different dependencies, and bind a newly reached branch with a new plan.

The `affected` query returns the changed results and their consumers. It is an upper bound. The caller verifies actual reads, including unsuccessful lookups. Stop propagation under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Report every malformed reference, then one cycle per strongly connected component with a witness path.
