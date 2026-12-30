# Motions

Use `@automovie/motions` to declare reusable outcomes and combine them into actions for every kind of entity. Keep finished content in productions. Leave scheduling, pose solving and simulation to the compiler and engines.

Compose actions through [public builders](.agents/skills/action-design/principle.md#source-layout). Keep [calculations](.agents/skills/action-design/principle.md#recognize-a-hidden-calculation) out of declarations and helpers, even in productions.

Request a [general law](.agents/skills/action-design/principle.md#when-a-capability-is-missing) for missing behavior. Never add motion-specific logic to the interface, compiler or engine.

Follow the project's root workflow for timing. Migrate every production caller, including consuming actions, during implementation. Then write the full test suite, including changes to test callers and fixtures. Reserve performance checks, playback and captures for verification.

For repository evidence, trace each [primitive or template](.agents/skills/contracts/SKILL.md) into its consuming action. Leave the answer false until independent review, the full relevant suites and checks of every affected consumer prove the action's promised behavior under Config's evidence rules.

| Skill | Use when |
| --- | --- |
| [Action design](.agents/skills/action-design/SKILL.md) | Write or combine primitives and templates, coordinate partners or vary a performance |
| [Motion contracts](.agents/skills/contracts/SKILL.md) | Check API composition for a primitive or template |
| [Verification](.agents/skills/verification/SKILL.md) | Check a declaration or performance |
