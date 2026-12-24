# Archetypes

`@automovie/archetypes` declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `@automovie/motions`.

Every public function returns [declarations](.agents/skills/construction/principle.md) only, without a domain algorithm, heuristic, fallback, store or motion anywhere in its call path, and works without any one preset. This package gives general capability, and finished content stays in productions. Of ornate decoration, only the geometry is in scope, such as profiles, sweeps and booleans. In shipped source it imports only `@automovie/interface`, and no product package depends on it.

| Task | Skill |
| --- | --- |
| Write or change a family, its dimensions, connections and contact sites, or define a space for an action | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its cut or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Test the promise of a model or environment | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

In this repository, the package's `capture` and `inspect` scripts skip the type check, so check a changed tool with the repository's test type check before trusting its output.
