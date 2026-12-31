# Context-driven planning

Trace [demand](../../../../../.agents/skills/optimization/work.md#demand) through the whole declaration and request context before [registering families](registration.md) or preparing solver inputs.

- Propagate required fields, intervals, checks and effects through query dependencies, including beyond requested bodies and intervals when validation, contacts or reports need them.
- Skip unrequested products, reports and drawing measurements unless another output, effect or check needs them.
- Distinguish unsupported operations from completed queries.

[Verify what runs on first use and after edits](../verification/SKILL.md).
