# Compiler

`@automovie/compiler` is AutoMovie's executable SDK boundary. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, memoized reuse, archive adoption and prepared readers, turning authored data into deterministic products while leaving domain algorithms to the layered implementation packages. Keep the authoring AST and shared data contracts in `@automovie/interface`. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md).

Supply each family with the registration and read operations it needs. Put the minimal shared contracts for these operations in `@automovie/interface` when they cross package boundaries. Keep database storage, session internals and tracking details private here.

Start with the [compiler purpose](.agents/skills/design/SKILL.md).

| Task | Skill |
| --- | --- |
| Trace a screenplay request to a query, its owner and a prepared reader | [Design](.agents/skills/design/SKILL.md) |
| Select work, reduce a solve or reuse a result across edits | [Optimization](.agents/skills/optimization/SKILL.md) |
| Check the public result, dependency trace, import cost or runtime cost of a change | [Verification](.agents/skills/verification/SKILL.md) |

Expose the entire public SDK through `src/index.ts`. Consumers import only from `@automovie/compiler`. Never add another public entry or export a package subpath.

| Public facade | Backing packages |
| --- | --- |
| `model` (`AutoMovieCompilerModel`) | `geometry`, `human`, `physics` |
| `environment` (`AutoMovieCompilerEnvironment`) | `geometry` |
| `motion` (`AutoMovieCompilerMotion`) | `kinematics`, `physics`, `human`, `geometry` |
| `film` (`AutoMovieCompilerFilm`) | `film`, `kinematics`, `physics`, `human`, `geometry` |

Session operations (`add`, `update`, `remove`, `edit`, `replace`, `open`, `pin`, `prepareSkin`, `archive`, `close` and `AutoMovieCompiler.refresh`) coordinate revisions, pins and storage across those facades.

Keep the synchronous facade small. Static imports from public implementation roots are allowed. No implementation package imports this facade.

Importing the SDK must avoid expensive initialization. Install a family's queries in the database on first use. A model or motion request must neither register film queries nor run film calculations. Measure import cost separately from the first request and verify which queries were registered and executed.

Include the public root in the [shared type check](../../.agents/skills/development/testing/SKILL.md#type-checking). Run focused tests with `pnpm --filter @automovie/compiler test <path>` and verify the installed root in CI.
