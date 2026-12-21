---
name: geometry
description: Builds and queries curves, surfaces, solids and meshes from admitted definitions and solves joint chains.
---

# Geometry

Keep the generating law as the source of truth. A mesh, a sampled ring or a hull is a derived view for one consumer and can lose the trim, orientation or exact position the law still holds.

Admit the whole definition before evaluating any part of it. Refuse with [findings](../../../../interface/.agents/skills/findings/SKILL.md#corrections) that name the premise that failed.

## Build and query

| Task | Read |
| --- | --- |
| Construct, join, trim and publish a solid or mesh | [Construction](construction.md) |
| Measure distance, separation, contact or a ray hit | [Queries](queries.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](chains.md) |
