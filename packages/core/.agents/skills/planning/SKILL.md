---
name: planning
description: Orders shared calculations by declared dependencies for the packages that produce them.
---

# Dependency planning

Core orders results without knowing what they mean. A producer package declares its results as dense ordinals with prerequisite rows. It keeps the laws, execution state, caches and diagnostic paths. Core depends on no producer and stores no computed values.

## Declare

Declare a prerequisite for every ordering a result needs, including observable effects and checks that must precede it. An undeclared ordering can change.

Supply only the active branch when alternatives have different dependencies, and bind a newly reached branch with a new plan. Split a node whose outputs depend on different inputs. A node returning two independent outputs can create a false cycle or a false invalidation.

## Query

`select(roots)` returns the requested results and their prerequisites. `affected(changed)` returns the changed results and their consumers. Both return subsequences of one deterministic order, with declaration order breaking ties among ready results.

`affected` is an upper bound. The producer decides where propagation stops, because only it can prove a recomputed result unchanged.

Report every malformed reference, then one cycle per strongly connected component with a witness path. Read declarations as data. Never run a getter or callback to discover a dependency.
