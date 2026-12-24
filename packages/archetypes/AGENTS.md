# Archetypes

`@automovie/archetypes` declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `@automovie/motions`.

Start every change to a model, garment or environment with [declarations](.agents/skills/construction/principle.md). Every public function keeps these principles:

- Return declarations only. Leave dependent measurements, solved placements and verdicts to [compiler queries](.agents/skills/construction/principle.md#recognize-a-bypass).
- Keep domain algorithms, heuristics, fallbacks and stores out of the [entire declaration path](.agents/skills/construction/principle.md#recognize-a-bypass), including shared helpers, callbacks and data tables.
- Keep action names, playback functions and sampled poses [out of the declaration](.agents/skills/construction/principle.md#no-motion).
- State each dimension's unit, range and source, or its [formula from other dimensions](.agents/skills/construction/family.md#write-the-declarations).
- Write declarations that work [without any one preset](.agents/skills/construction/family.md#write-the-declarations).

In this repository, each public function proves them in a statement below `predicate/`, with `- satisfied: true` at the end of [every section](.agents/skills/contracts/SKILL.md#verdict).

| Task | Skill |
| --- | --- |
| Test the promise of an archetype model or environment layout | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Write or change an object or animal family, its dimensions, connections and contact sites | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its cut or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Define how a space accommodates an action | [Environment design](.agents/skills/environments/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

## Verify

In this repository, run the `capture` and `inspect` scripts with `pnpm --filter @automovie/archetypes <script>`. They skip the type check, so check a changed tool with the repository's test type check before trusting its output.
