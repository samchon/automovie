# Motions

`@automovie/motions` declares reusable outcomes and combines them into actions for every kind of entity. `@automovie/interface` owns the authoring types. The compiler owns motion algorithms, physical calculations, scheduling, optimization, execution and playback.

Read the [declaration boundary](.agents/skills/action-design/principle.md) before starting. Every public function returns only declaration nodes and references, and works for every body without a changed number. Express a new action as declarations alone, without a change of the compiler. Never ask for a rule for one action or one body part.

This package gives general capability, and finished content stays in productions. In shipped source it imports only `@automovie/interface`.

| Task | Skill |
| --- | --- |
| Write or change a primitive or a template, or combine movements and partners | [Action design](.agents/skills/action-design/SKILL.md) |
| Test the promise of a motion primitive or template | [Motion contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or a displayed performance | [Verification](.agents/skills/verification/SKILL.md) |
