# Compiler

`@automovie/compiler` is AutoMovie's executable SDK boundary. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, stored results, archive adoption and the revision binding of prepared readers, turning authored data into deterministic products while leaving domain algorithms to the layered implementation packages. Keep the authoring AST and shared data contracts in `@automovie/interface`. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md).

Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages). Keep database storage, session internals and tracking details private here.

| Task | Skill |
| --- | --- |
| Trace a screenplay request to a query, its owner and a prepared reader | [Design](.agents/skills/design/SKILL.md) |
| Select work, reduce a solve or reuse a result across edits | [Optimization](.agents/skills/optimization/SKILL.md) |
| Check the public result, dependency trace, import cost or runtime cost of a change | [Verification](.agents/skills/verification/SKILL.md) |

Expose the entire public SDK through `src/index.ts`. Never add another public entry or export a package subpath.

Keep the synchronous facade small. Static imports from public implementation roots are allowed.

Importing the SDK must avoid expensive initialization. Install a family's queries in the database on its first request.

Include the public root in the [test ttsc watch](../../.agents/skills/development/testing/SKILL.md#type-checking). Run focused tests under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs) and verify the installed root in CI.
