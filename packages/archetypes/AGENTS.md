# Archetypes

`@automovie/archetypes` declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `@automovie/motions`.

Start every model and environment change with [model and environment declarations](.agents/skills/construction/principle.md).

| Task | Skill |
| --- | --- |
| Test the promise of an archetype model or environment layout | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Write or change an object or animal family, its dimensions, connections and contact sites | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its cut or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Define how a space accommodates an action | [Environment design](.agents/skills/environments/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

## Verify

In this repository, run the `capture` and `inspect` scripts with `pnpm --filter @automovie/archetypes <script>`. They skip the type check, so check a changed tool with the repository's test type check before trusting its output.
