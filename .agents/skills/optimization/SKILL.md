---
name: optimization
description: Makes a calculation cheap at unchanged quality.
---

# Optimization

A result that passes its checks above its consumer's time or memory budget fails. Fix its cost in the same change.

Before designing a solve, a store or a table, read an open-source implementation of the same primitive, where one exists, down to its solver core, primitives and data structures. A keyword search is not research.

| Task | Read |
| --- | --- |
| Choose between a closed form, a solve and a simulation, or decide what to compute and when | [Work](work.md) |
| Solve for unknowns, search candidates, or accept or refuse a solution | [Solving](solving.md) |
| Store a result, recompute after an edit, or precompute a table | [Store a result](reuse.md) |
| Check a limit over a whole interval or divide an error budget | [Accuracy](accuracy.md) |
| Profile a calculation, compare two versions, or decide whether to keep a change | [Measurement](measurement.md) |
