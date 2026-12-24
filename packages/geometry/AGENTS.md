# Geometry

`@automovie/geometry` owns AutoMovie's deterministic math, certified binary64 numerics, curve, solid and garment-cut construction, static spatial queries such as narrowphase separation and penetration, chain and joint-range solvers, mass and centre-of-mass evaluators, dependency planning, and model and environment queries. The anatomical skeleton and body measurements belong to `@automovie/human`. Continuous clearance, contact mechanics and physical integration belong to `@automovie/physics`. Sessions, stores and database state belong to `@automovie/compiler`.

- [Write each operation](.agents/skills/contracts/clauses.md#no-subject-knowledge) for every hierarchy or shape its input can describe.
- Answer with the best value beside its findings. Leave out only the part that cannot be built, and give no value only when nothing remains. The part that finds a fault tells it once, at the place the author can change.
- [Cite](../../.agents/skills/development/foreign-source.md#evidence) the source of each domain algorithm, solver and numerical coefficient.
- In shipped source, import no workspace package other than `@automovie/interface`, and no `node:` module or `three`. The compiler reaches this package through the registration and read contracts of `interface` that it injects. Never import `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Resolve a model or environment layout, place its parts or keep its results across edits | [Model and environment queries](.agents/skills/models/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids, meshes or garment cuts, or solve joint chains | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify binary64 signs, enclosures or roots, solve a linear system or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Order shared calculations by declared dependencies | [Dependency planning](.agents/skills/planning/SKILL.md) |
| Verify geometric correctness, numerical bounds, edits and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
