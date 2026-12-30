# Environments

Use `@automovie/environments` to declare ground, buildings, rooms, passages and routes. Take objects from the caller. Leave [layout, fit and routing](.agents/skills/place-design/principle.md#what-belongs-here) to the compiler and engines.

Compose places through [public builders](.agents/skills/place-design/files.md). [Request missing spatial laws](.agents/skills/place-design/capabilities.md) from their owners. Never [solve them locally](.agents/skills/place-design/principle.md#recognize-a-hidden-calculation).

Follow the project's root workflow for timing. Migrate [place declarations and all production callers](.agents/skills/place-design/principle.md#replace-a-declaration) during implementation. Then write the full test suite, including changes to test callers and fixtures. Reserve test runs and captures for verification.

For repository evidence, record how each primitive and template expresses its spatial relation under [API composition](.agents/skills/contracts/SKILL.md). Keep each answer false until independent review and passing results for the full relevant suites and every affected consumer prove it under Config's evidence rules.

| Task | Skill |
| --- | --- |
| Decide what belongs in this package, write or replace a primitive or template, take things from the caller, or place and repeat contents | [Place design](.agents/skills/place-design/SKILL.md) |
| Check API composition for a primitive or template | [Environment contracts](.agents/skills/contracts/SKILL.md) |
| Verify compiled places after edits, faults or reuse and choose inspections | [Verification](.agents/skills/verification/SKILL.md) |
