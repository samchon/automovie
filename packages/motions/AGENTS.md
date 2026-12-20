# Motions

`@automovie/motions` declares reusable outcomes and combines them into actions for every kind of entity. `@automovie/interface` owns the authoring types. The compiler owns motion algorithms, physical calculations, scheduling, optimization, execution and playback.

Read the [declaration boundary](.agents/skills/action-design/principle.md) and each applicable skill before starting. Reassess the need for each primitive and template, its meaning and its observable result before choosing its representation.

Trace a change through the displayed action. A successful fit can still lose contact when another layer writes the same joints. Check [combined movements](.agents/skills/action-design/composition.md) and [replay](.agents/skills/verification/replay.md) together when ownership changes.

| Task | Skill |
| --- | --- |
| Write or change a primitive or a template, or combine movements and partners | [Action design](.agents/skills/action-design/SKILL.md) |
| State the contract clauses for a motion primitive or template | [Motion contracts](.agents/skills/contracts/SKILL.md) |
| Extend the compiler service behind a declaration or trace its dependencies | [Compiler](.agents/skills/compiler/SKILL.md) |
| Solve poses, fit paths or prepare playback in the owning compiler package | [Motion optimization](.agents/skills/optimization/SKILL.md) |
| Check a declaration, a plan, a replay or a displayed performance | [Verification](.agents/skills/verification/SKILL.md) |

## Extending the vocabulary

When existing actions cannot express a scene, build a production template from public SDK operations. Keep staging choices in the production.

If an operation is missing, extend its source package. Leave the installation intact. [Missing capabilities](.agents/skills/action-design/principle.md#when-a-capability-is-missing)

- Refer to participants, contact sites, joints, props and supports by id. The compiler binds them to model and environment products.
- Use declaration builders that return data. Keep compiler calls, prepared values and live readers out of the declaration package.
