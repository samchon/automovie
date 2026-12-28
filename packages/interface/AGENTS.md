# Interface

`@automovie/interface` owns the type-only contracts that cross package boundaries: the authoring AST, shared data contracts, findings and shared query registration and read types.

- Add a type, variant or field only when it passes the [type test](.agents/skills/types/SKILL.md#test-a-type) across unrelated actions and rigs, things or places; never add one for a single motion, model or scene.
- Keep source type-only with no runtime dependency, keep single-package types with their package, expose generator inputs and products through [open registries](.agents/skills/types/SKILL.md#ownership-and-registries), and never leak downstream errors or `src/internal/` types.
- State authored intent and inputs as data so compiler planners can inspect work without callbacks, and let the compiler fill derived results alongside [typed findings](.agents/skills/findings/SKILL.md).
- Because this package has no tests, trace every producer and reader after changing a unit, frame, clock, demand meaning, missing-value meaning or failure policy, and verify it in the computing package under [Domains](.agents/skills/domains/SKILL.md#verification).

| Task | Skill |
| --- | --- |
| Check ownership, naming, registries or whether a type, variant or field may exist | [Types](.agents/skills/types/SKILL.md) |
| Specify units, frames, clocks, demand, missing-value meanings, identity, prepared readers or contract verification | [Domains](.agents/skills/domains/SKILL.md) |
| Design corrections, causes of failure, proofs or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |
