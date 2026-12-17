---
name: dynamics
description: Solves kinematic chains and integrates physical responses as reusable kernels.
---

# Dynamics

Return what a kernel could not do as data. A solve that clamps, stops at a joint limit or runs out of budget says so in its result, so the caller can refuse or choose another plan.

| Task | Read |
| --- | --- |
| Solve a chain, apply joint ranges or minimize a residual | [Kinematics](kinematics.md) |
| Integrate bodies, joints and contacts or replay a record | [Simulation](simulation.md) |
