# Compiler

`@automovie/compiler` is AutoMovie's executable SDK boundary. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, stored results, archive adoption and the binding of prepared readers to revisions. Domain algorithms belong to the implementation packages, and the authoring AST and shared data contracts to `@automovie/interface`.

Sessions, the database and dependency tracking [treat every query alike](.agents/skills/contracts/clauses.md#no-subject-knowledge), by its declared inputs, recorded reads, result and findings. Like the [general engine](../../.agents/skills/project/SKILL.md#general-engine), they hold no branch, field or table for one action, body part or body. A new motion or body changes no file in this package.

Keep the public surface in one entry and the import free of domain work.

- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Install a family's queries and initialize its tables on its first request, never on import, and check it under [loading](.agents/skills/verification/SKILL.md#loading).
- Import implementation packages statically and only through their public roots.
- Keep database storage, session internals and tracking details private.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define a query's result, failure or prepared reader, or trace a declaration to its query | [Design](.agents/skills/design/SKILL.md) |
| Track a query's reads or keep its result across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Check the public result, dependency trace, import cost or runtime cost of a change | [Verification](.agents/skills/verification/SKILL.md) |
