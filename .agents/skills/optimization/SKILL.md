---
name: optimization
description: Makes a calculation cheap at unchanged quality.
---

# Optimization

A result that passes its checks above its consumer's time or memory budget fails. Fix its cost in the same change.

Before designing a solve, a store or a table, read an open-source implementation of the same primitive, where one exists, down to its solver core, primitives and data structures. A keyword search is not research.

| Task | Read |
| --- | --- |
| Choose between a closed form, a solve and a simulation, skip unused work, split preparation from each read, or keep results independent of read and worker order | [Work](work.md) |
| Solve for unknowns, search candidates, choose a start, or accept or refuse a solution | [Solving](solving.md) |
| Store a result, choose its key, or recompute after an edit | [Store a result](reuse.md) |
| Check a limit such as clearance over a whole interval, divide an error budget, fit a curve through solved values, or choose a simulation step | [Accuracy](accuracy.md) |
| Precompute a table and interpolate it, or keep a table of measured values | [Interpolation tables](interpolation.md) |
| Profile a calculation, compare two versions, or decide whether to keep a change | [Measurement](measurement.md) |
