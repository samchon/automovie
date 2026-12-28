# Geometry

`@automovie/geometry` owns deterministic binary64 math, shapes, static spatial queries, model and space assembly, and shared headless records needed below `@automovie/render`.

- Keep every operation general for [every hierarchy or shape](.agents/skills/contracts/clauses.md#no-subject-knowledge), handle failing geometric properties across all shapes, and name shared materials by substance rather than body part or animal.
- Build and measure only what views, contacts or queries read under [mission strategy](.agents/skills/mission/SKILL.md#algorithmic-strategy), certify [signs](.agents/skills/numerics/SKILL.md#certify-a-sign) only where topology, contact or admission depends on them, and skip mass aggregation for geometry or joints alone.
- Expose reusable prepared queries through the public root, keep operations stateless across requests with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide), and keep one private declaration per file under `src/internal/`.
- Import only `@automovie/interface` in shipped source, never import or dynamically load `node:` or `three`, and inject host-accelerated functions from the caller or `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, target boundaries, statelessness or algorithmic strategy | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a service or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids, garment cuts, layouts or joint ranges | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify signs or roots, solve linear systems or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Verify geometric laws, numerical bounds, edits or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
