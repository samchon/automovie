# Compiler

AutoMovie is an animator. Use `@automovie/compiler` as the executable SDK for on-demand declaration compilation, sessions, the dependency-tracked database, stores, archive integrity and prepared-reader bindings. Leave shared contracts to `@automovie/interface` and domain calculations to implementation packages.

- Prepare [curves and attachments](.agents/skills/mission/planning.md#select-the-work) for arbitrary seeks without simulation.
- Keep services general for [any declaration](.agents/skills/mission/ownership.md).
- Resolve a [missing capability](.agents/skills/mission/ownership.md#missing-capabilities) through the owning engine and every affected public consumer.
- Resolve kinds, readers, relations and products by [owner registration](.agents/skills/mission/registration.md) and install each family on first request.
- [Plan](.agents/skills/mission/planning.md) from the whole declaration and request before preparing inputs.
- [Isolate sessions and snapshots](.agents/skills/incremental/snapshots.md).
- [Propagate upstream and storage findings](.agents/skills/incremental/findings.md).
- Expose the SDK only from `src/index.ts` and follow the [import rules](.agents/skills/mission/imports.md).

| Task | Skill |
| --- | --- |
| Check ownership, imports, registration or request planning | [Mission](.agents/skills/mission/SKILL.md) |
| Define results, track reads, isolate snapshots or reuse work across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Wire staging passes, track staging dependencies or bind continuation state | [Staging passes](.agents/skills/incremental/staging.md) |
| Verify lazy loading, edit reuse, isolation or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
