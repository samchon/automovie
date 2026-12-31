# Motions

Use `@automovie/motions` to declare reusable outcomes and combine them into actions for any entity. Keep finished content in productions and leave scheduling, pose solving and simulation to the compiler and engines.

Compose actions through [public builders](.agents/skills/action-design/principle.md#source-layout). Keep [calculations](.agents/skills/action-design/principle.md#recognize-a-hidden-calculation) out of declarations and helpers, including in productions.

Request a [general law](.agents/skills/action-design/principle.md#when-a-capability-is-missing) for missing behavior. Never add motion-specific logic to the interface, compiler or engine.

For package evidence, adjudicate each [primitive or template](.agents/skills/contracts/SKILL.md) from actual source and all helpers: public compiler-facing declarations for primitives, public primitives and templates for templates, and no local algorithms.

| Skill | Use when |
| --- | --- |
| [Action design](.agents/skills/action-design/SKILL.md) | Write or combine primitives and templates, coordinate partners or vary a performance |
| [Motion contracts](.agents/skills/contracts/SKILL.md) | Check API composition for a primitive or template |
| [Verification](.agents/skills/verification/SKILL.md) | Check a declaration or performance |
