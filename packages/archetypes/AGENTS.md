# Archetypes

`@automovie/archetypes` declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `@automovie/motions`.

Start every change to a model, garment or environment with [declarations](.agents/skills/construction/principle.md). Every public function returns declarations only, without a domain algorithm, heuristic, fallback, store or motion anywhere in its call path, and works without any one preset. What the compiler is to calculate is [added to it in general form](.agents/skills/construction/principle.md#missing-capabilities), never made here.

This package gives general capability, and finished content stays in productions. In shipped source it imports only `@automovie/interface`, and no product package depends on it.

| Task | Skill |
| --- | --- |
| Test the promise of an archetype model or environment layout | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Write or change an object or animal family, its dimensions, connections and contact sites | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its cut or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Define how a space accommodates an action | [Environment design](.agents/skills/environments/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

In this repository, the package's `capture` and `inspect` scripts skip the type check, so check a changed tool with the repository's test type check before trusting its output.
