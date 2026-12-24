# Geometry

`@automovie/geometry` owns AutoMovie's deterministic math, certified binary64 numerics, curve, solid and garment-cut construction, static spatial queries such as narrowphase separation and penetration, chain and joint-range solvers, mass and centre-of-mass evaluators, dependency planning, and model and environment queries. The anatomical skeleton and body measurements belong to `@automovie/human`. Continuous clearance, contact mechanics and physical integration belong to `@automovie/physics`. Sessions, stores and database state belong to `@automovie/compiler`.

Apply these rules to every change in the package.

- Keep the [engine general](../../.agents/skills/project/SKILL.md#general-engine) by [writing each operation](.agents/skills/contracts/clauses.md#no-subject-knowledge) for every hierarchy or shape its input can describe. Read lengths, axes, limits and masses from that input.
- Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value.
- In shipped source, import no workspace package other than `@automovie/interface`, under the [package boundaries](../../.agents/skills/project/SKILL.md#packages).
- Choose and stage each calculation under [optimization](../../.agents/skills/optimization/SKILL.md).
- Where an open-source implementation exists, cite the implementation and tests that the optimization research read for each domain algorithm, solver and numerical coefficient, with its revision and source location, under [evidence](../../.agents/skills/development/foreign-source.md#evidence).

| Task | Skill |
| --- | --- |
| Write or change a service, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Resolve a model or environment layout, place its parts or keep its results across edits | [Model and environment queries](.agents/skills/models/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids, meshes or garment cuts, or solve joint chains | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify binary64 signs, enclosures or roots, solve a linear system or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Order shared calculations by declared dependencies | [Dependency planning](.agents/skills/planning/SKILL.md) |
| Verify geometric correctness, numerical bounds, edits and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
