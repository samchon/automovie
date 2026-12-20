---
name: geometry
description: Builds and queries curves, surfaces, solids and meshes from admitted definitions.
---

# Geometry

Keep the generating law as the source of truth. A mesh, a sampled ring or a hull is a derived view for one consumer and can lose the trim, orientation or exact position the law still holds.

Admit the whole definition before evaluating any part of it. Refuse with the premise that failed, the input path, the expected condition and a correction an author can apply.

## Build and query

| Task | Read |
| --- | --- |
| Construct, join, trim and publish a solid or mesh | [Construction](construction.md) |
| Measure distance, separation, contact or a ray hit | [Queries](queries.md) |
