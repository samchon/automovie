# Compiler

`@automovie/compiler` exposes the executable SDK. Keep the authoring AST and shared data contracts in `@automovie/interface`. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md).

Own sessions, database storage, dependency tracking, caches and their private types here. Supply each family with the registration and read operations it needs. Put the minimal shared contracts for these operations in `@automovie/interface` when they cross package boundaries.

Start with the [compiler purpose](.agents/skills/design/SKILL.md).

| Task | Skill |
| --- | --- |
| Trace a screenplay request to a query, its owner and a prepared reader | [Design](.agents/skills/design/SKILL.md) |
| Select work, reduce a solve or reuse a result across edits | [Optimization](.agents/skills/optimization/SKILL.md) |
| Check the public result, dependency trace or cost of a change | [Verification](.agents/skills/verification/SKILL.md) |

Expose the entire public SDK through `src/index.ts`. Consumers import only from `@automovie/compiler`. Never add another public entry or export a package subpath.

| Requested family | Implementation |
| --- | --- |
| Model, environment | Geometry |
| Human | Human |
| Motion | Kinematics |
| Film | Film |

Keep the synchronous facade small. Static imports from public implementation roots are allowed. No implementation package imports this facade.

Importing the SDK must avoid expensive initialization. Install a family's queries in the database on first use. A model or motion request must neither register film queries nor run film calculations. Measure import cost separately from the first request and verify which queries were registered and executed.

Include the public root in the [shared type check](../../.agents/skills/development/testing/SKILL.md#type-checking). Run focused tests with `pnpm --filter @automovie/compiler test <path>` and verify the installed root in CI.
