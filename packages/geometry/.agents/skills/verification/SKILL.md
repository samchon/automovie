---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness, edits and measured operation counts independently.
---

# Geometry verification

- Test each [certified sign](../numerics/SKILL.md#certify-a-sign) against exact evaluation on adjacent binary64 values on both sides of its threshold, signed zeros, extreme exponents and collinear, coincident and tangent inputs.
- Reuse a rejected join's indices in a later join and require no surviving vertex, seam or extreme. Mirror a construction and require preserved winding and provenance.
- When carrying a mesh to another surface, test unchanged connectivity, a new crossing and a lost crossing. Measure the surface residual at the returned vertices. Check both vertex normals and face winding against the target surface independently.
- Rename the joints of a hierarchy and require the same values.
- Move a parent and check child placements and clearances. Change only appearance and require zero geometry builds. Change only mass and require no rebuild of mass-independent shapes.
- Request shapes or joints alone and require zero mass aggregations. Then request total mass and verify the aggregation runs.
- For queries, solves and representations, [count](../../../../../.agents/skills/optimization/measurement.md) node visits, primitive and basis evaluations, exact predicates, allocations and stored entries. Verify no cache survives the request.
