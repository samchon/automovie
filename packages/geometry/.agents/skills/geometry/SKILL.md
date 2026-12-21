---
name: geometry
description: Builds and queries curves, surfaces, solids, meshes and garment cuts from admitted definitions and solves joint chains.
---

# Geometry

Keep the generating law as the source of truth. A mesh, a sampled ring or a hull is a derived view for one consumer and can lose the trim, orientation or exact position the law still holds.

Admit the whole definition before evaluating any part of it.

| Task | Read |
| --- | --- |
| Construct, join, trim, sew or publish a curve, solid or mesh, or evaluate its mass | [Construction](construction.md) |
| Measure distance, separation, contact or a ray hit | [Queries](queries.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](chains.md) |
