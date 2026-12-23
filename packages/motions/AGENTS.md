# Motions

`@automovie/motions` declares reusable outcomes and combines them into actions for every kind of entity. `@automovie/interface` owns the authoring types. The compiler owns motion algorithms, physical calculations, scheduling, optimization, execution and playback.

Read the [declaration boundary](.agents/skills/action-design/principle.md) before starting. Every public function keeps these principles:

- Return only [declaration nodes and references](.agents/skills/action-design/principle.md#recognize-a-hidden-calculation).
- Hold [no solver, search, retiming, clearance check or other listed item](.agents/skills/action-design/principle.md#what-a-template-or-primitive-never-holds), and no number, table or pose that fits only one body.
- State a primitive's outcome [without naming an action](.agents/skills/action-design/primitives.md#write-the-declaration) that uses it.
- Give each parameter a meaning, a unit and a range, or derive it from such parameters by a [rule that holds for every body](.agents/skills/action-design/principle.md#evidence).
- Trace measured action data to its [source](.agents/skills/action-design/principle.md#evidence).

In this repository, each public function proves them in a statement below `predicate/`, with `- satisfied: true` at the end of [every section](.agents/skills/contracts/SKILL.md#verdict).

Express a new action as declarations alone, without a change of the compiler. When a correct and possible declaration is [refused](.agents/skills/action-design/principle.md#when-a-declaration-is-refused), state the general capability the compiler lacks. Never ask for a rule for one action or one body part.

Trace a change through the displayed action. Check [combined movements](.agents/skills/action-design/composition.md) when control of a prop or channel passes.

| Task | Skill |
| --- | --- |
| Write or change a primitive or a template, or combine movements and partners | [Action design](.agents/skills/action-design/SKILL.md) |
| Test the promise of a motion primitive or template | [Motion contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or a displayed performance | [Verification](.agents/skills/verification/SKILL.md) |

## Extending the vocabulary

When existing actions cannot express a scene, build a production template from public SDK operations. Keep staging choices in the production.

If an operation is missing, follow [missing capabilities](.agents/skills/action-design/principle.md#when-a-capability-is-missing).
