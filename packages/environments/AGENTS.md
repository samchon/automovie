# Environments

`@automovie/environments` is the package for declaring places, such as ground, buildings, rooms, passages and routes, from reusable primitives and templates. The caller supplies every thing that stands in them, and the compiler derives every result. Until this folder has a manifest it ships nothing, and `@automovie/archetypes` ships the place functions under its own skills.

| Task | Skill |
| --- | --- |
| Decide what belongs in this package, write a primitive or template, take things from the caller, or place and repeat contents | [Place design](.agents/skills/place-design/SKILL.md) |
| Test the promise of a primitive or template and state its verdict | [Environment contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration under changed names, sizes, counts and contents | [Verification](.agents/skills/verification/SKILL.md) |
