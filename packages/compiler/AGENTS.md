# Compiler

`@automovie/compiler` is AutoMovie's executable SDK boundary. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, stored results, archive adoption and the binding of prepared readers to revisions. Domain algorithms belong to the implementation packages, and the authoring AST and shared data contracts to `@automovie/interface`.

Keep the public surface in one entry and the import free of domain work.

- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Importing the SDK initializes no domain table and installs no query. Install a family's queries in the database on its first request.
- Static imports from the public roots of implementation packages are allowed.
- Keep database storage, session internals and tracking details private.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value. Consumers import the compiler SDK only from `@automovie/compiler`, under the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Define a query's result, failure or prepared reader, or trace a declaration to its query | [Design](.agents/skills/design/SKILL.md) |
| Track a query's reads or keep its result across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Check the public result, dependency trace, import cost or runtime cost of a change | [Verification](.agents/skills/verification/SKILL.md) |
