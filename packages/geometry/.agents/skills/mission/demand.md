# Choose what to compute

Take stated dimensions as given.

Limit [geometric detail](../../../../../.agents/skills/optimization/work.md#representation) to what views, contacts and queries require.

Require a shape property only when the operation depends on it. Require a closed solid for volume and allow open surfaces for drawing.

Compute only the mass properties and loads a query, balance calculation or check reads, and only for the parts it uses. Skip mass aggregation for geometry or joints alone.

Reuse mass-independent shapes after a mass edit. [Check which queries run and which measurements change](../verification/edits.md).
