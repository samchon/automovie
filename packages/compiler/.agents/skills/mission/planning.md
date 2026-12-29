# Context-driven planning

Trace [demand](../../../../../.agents/skills/optimization/work.md#demand) through the whole declaration and request context before [registering families](registration.md) or preparing solver inputs.

- Propagate required fields, intervals, checks and effects through query dependencies.
- Follow dependencies beyond requested bodies and intervals when validation, contacts or reports require them.
- Skip unrequested reports, drawing measurements and mass aggregation unless another output, effect or check needs them.
- Mark uncomputed outputs explicitly.
- Distinguish unsupported operations from completed queries.
- Carry [findings](../incremental/findings.md) through each query.

[Verify what runs on first use and after edits](../verification/SKILL.md).
