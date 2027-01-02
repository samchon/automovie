# Context-driven planning

Eliminate unnecessary passes before optimizing the calculations inside them. For basic animation, use `prepare` to build the movement curves and lookup indexes once. Limit `time` to locating and evaluating prepared segments.

## Select the work

1. Work backward from each requested value, required check and observable effect. Identify the bodies, coordinates and intervals each needs before constructing engine inputs.
2. Fold constants, share common expressions and retain prescribed motion as known curves. Discard unused passes and their input preparation even on a cold request.
3. Resolve missing coordinates by interpolation or direct geometry where sufficient. Ask the owning engine to solve only the remaining constraints on the affected intervals. A missing root coordinate alone does not require dynamics.
4. For each mass, collision or dynamics operation, identify the required output or check that depends on it and why a cheaper method cannot supply it. Omit the operation when no such dependency exists. Never simulate a prescribed trajectory to reconstruct it.
5. Reuse prepared curves and valid proofs across consumers. After edits, recompute only what the changed dependencies affect. Keep optional audits separate from playback preparation and preserve mandatory checks, tolerances and ordered findings.

## Trace dependencies

Trace [demand](../../../../../.agents/skills/optimization/work.md#demand) through the whole declaration and request context before [registering families](registration.md) or preparing solver inputs.

- Propagate required fields, intervals, checks and effects through query dependencies, including beyond requested bodies and intervals when validation, contacts or reports need them.
- Skip unrequested products, reports and drawing measurements unless another output, effect or check needs them.
- Distinguish unsupported operations from completed queries.

[Verify what runs on first use and after edits](../verification/SKILL.md).
