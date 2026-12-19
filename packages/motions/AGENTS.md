# Motions

`@automovie/motions` owns action laws, composition and compilation for every kind of entity. A law turns an intended outcome into motion readable at any film time.

Read each applicable skill before starting.

Trace a change through the displayed action. A successful fit can still lose contact when another layer writes the same joints. Check [combined movements](.agents/skills/action-design/composition.md) and [replay](.agents/skills/verification/replay.md) together when ownership changes.

| Task | Skill |
| --- | --- |
| Start any change to a template, a primitive or the compiler | [The compiler computes all motion](.agents/skills/action-design/principle.md) |
| Write or change a primitive or a template, or combine movements and partners | [Action design](.agents/skills/action-design/SKILL.md) |
| State the contract clauses for a motion primitive or template | [Motion contracts](.agents/skills/contracts/SKILL.md) |
| Add an operation, or plan, order, time, share and reuse work in the compiler | [Compiler](.agents/skills/compiler/SKILL.md) |
| Solve poses, fit paths, prepare playback or adapt recorded motion in a compiler service | [Motion optimization](.agents/skills/optimization/SKILL.md) |
| Check a declaration, a plan, a replay or a displayed performance | [Verification](.agents/skills/verification/SKILL.md) |

## Extending the vocabulary

When existing actions cannot express a scene, build a production template from public SDK operations. Keep staging choices in the production.

If an operation is missing, extend its source package. Leave the installation intact. [Missing capabilities](.agents/skills/action-design/principle.md#when-a-capability-is-missing)

- Define authorable choices in `@automovie/interface`.
- Put reusable action laws here and general mathematics in `@automovie/core`.
- Accept shape, joints and contact sites from the caller. Models supply physical facts. Actions decide how to use them.
