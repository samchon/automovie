# Compiler

Use `@automovie/compiler` as the executable SDK. Plan and run declaration compilation on demand. Keep sessions, the dependency-tracked database, stores, archive integrity and prepared-reader bindings here. Delegate domain calculations to implementation packages.

- Keep services general for [any declaration](.agents/skills/mission/ownership.md).
- Resolve a [missing capability](.agents/skills/mission/ownership.md#missing-capabilities) through the owning engine and every affected public consumer.
- Resolve kinds, readers, relations and products through [owner registration](.agents/skills/mission/registration.md).
- [Plan](.agents/skills/mission/planning.md) from the whole declaration and request before preparing inputs.
- [Install each family](.agents/skills/mission/registration.md) on first request.
- [Isolate sessions and snapshots](.agents/skills/incremental/snapshots.md).
- [Propagate upstream and storage findings](.agents/skills/incremental/findings.md).
- Expose the SDK only from `src/index.ts` and follow the [browser import rules](.agents/skills/mission/imports.md).

| Task | Skill |
| --- | --- |
| Check ownership, imports, registration or request planning | [Mission](.agents/skills/mission/SKILL.md) |
| Define results, track reads, isolate snapshots or reuse work across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Change a staging pass or add staging state | [Staging passes](.agents/skills/incremental/staging.md) |
| Verify lazy loading, edit reuse, isolation or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
