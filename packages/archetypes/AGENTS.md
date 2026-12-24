# Archetypes

`@automovie/archetypes` declares parametric models, garments and environments through the SDK. The compiler resolves them and owns their physics, checks and optimization. Motion declarations belong to `@automovie/motions`.

| Task | Skill |
| --- | --- |
| Write or change a family, its dimensions, connections and contact sites, or define a space for an action | [Construction](.agents/skills/construction/SKILL.md) |
| Declare or verify a garment, its cut or its fit | [Garments](.agents/skills/garments/SKILL.md) |
| Test the promise of a model or environment | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

- Every public function returns [declarations](.agents/skills/construction/principle.md) only, anywhere in its call path, and works without any one preset.
- Give general capability here. Finished content stays in productions. Of ornate decoration, only the geometry is in scope, such as profiles, sweeps and booleans.
- In shipped source, import only `@automovie/interface`. No product package depends on this one.
- In this repository, the `capture` and `inspect` scripts skip the type check, so check a changed tool with the repository's test type check before trusting its output.
