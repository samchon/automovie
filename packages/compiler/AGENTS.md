# Compiler

`@automovie/compiler` is the executable SDK. It plans and runs declaration compilation on demand, owns sessions, the dependency-tracked database, stores, archive integrity and prepared-reader bindings, and delegates domain calculations to implementation packages.

- Keep every service general for [any declaration](.agents/skills/contracts/clauses.md#ownership-and-demand) and resolve kinds, readers, relations and products through [owner registration](.agents/skills/mission/SKILL.md#boundaries-and-registration), never closed tables.
- Plan from the whole declaration and request context before preparing inputs, skip work unused by the picture or checks under [planning strategy](.agents/skills/mission/SKILL.md#context-driven-planning), and report uncomputed fields explicitly rather than as zero or success.
- Install each family on first request, isolate sessions and snapshots under [incremental queries](.agents/skills/incremental/SKILL.md), and propagate upstream errors, warnings and storage findings.
- Expose the SDK only from `src/index.ts`, follow static public-root [layering](.agents/skills/mission/SKILL.md#boundaries-and-registration), and import no `node:` module or Node built-in in shipped source.

| Task | Skill |
| --- | --- |
| Check ownership, layering, registration, context-driven planning or target boundaries | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a service, public function or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define query results, track reads, isolate snapshots or keep results across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Change a staging pass or add staging state | [Passes of a staging](.agents/skills/incremental/staging.md) |
| Verify lazy loading, edit reuse, isolation or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
