---
name: compiler
description: Derives an execution plan from the dependencies and observable effects of composed motion.
---

# Motion compiler

## Represent the whole composition

Use one discriminated syntax tree for primitives, nested templates, choices and repeats. Keep domain equations in the leaves. Expose a separate result wherever a consumer can stop or an edit can preserve earlier work.

For each operation, identify what it reads and writes, in which frame and over which interval. Distinguish pure values from observations, state changes and event delivery. Keep each call's bindings and clock separate from the shared definition.

## Derive the plan

1. Validate every branch without executing it. Report independent structural errors in source order.
2. Trace requested results and mandatory effects backward through calls. Follow each read to the write it observes. Remove dead calculations, including arguments used only by discarded outputs.
3. Propagate known values and simplify choices. If a choice depends on a live observation, defer each branch's exclusive inputs until selection.
4. Merge common subexpressions only where inputs, frame, time and lifetime agree. Two calls can share a pose and still emit two events.
5. Order producers before consumers. Preserve the order of observable reads, overlapping writes, blends and refusals. Solve genuinely coupled constraints together.

## Invalidate forward, evaluate on demand

Record the dependencies actually read. On an edit, invalidate their affected descendants. Rebuild only those reached by the next request. Keep the previous accepted plan usable if preparation fails.

A moving surface changes a ball's impact and rebound while leaving its launch intact. A change in restitution affects only the rebound. A miss requires no material read.

Count these reads through the caller. Compare incremental and fresh plans for poses, event order and refusals under [independent seeks](../verification/SKILL.md).
