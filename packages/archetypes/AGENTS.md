# Archetypes

Archetypes declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `motions`.

Start every model and environment change with the [declaration boundary](.agents/skills/construction/principle.md).

| Task | Skill |
| --- | --- |
| State the contract clauses for an archetype model or environment layout | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Write or change an object or animal family, its dimensions, connections and contact sites | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its material or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Define how a space accommodates an action | [Environment design](.agents/skills/environments/SKILL.md) |
| Trace an incorrect assembly or placement to its owner | [Declaration owners](.agents/skills/construction/principle.md#owners) |
| Measure the cost of a selected product or an edit | [Optimization](.agents/skills/optimization/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

## Verify

In this repository, run the `capture` and `inspect` scripts with `pnpm --filter @automovie/archetypes <script>`. They run the CLI source without a type check.
