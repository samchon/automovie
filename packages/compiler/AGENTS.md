# Compiler

`@automovie/compiler` is the executable SDK. It owns declaration sessions, the incremental dependency-tracked database, lazy family registration, stores, archive integrity, query wiring and demand gating, and the binding of prepared readers to revisions. Domain algorithms, including rig construction, forward kinematics, cord and sheet mechanics, and staging play-loop and edit-reuse algorithms, belong to the implementation packages, and the authoring AST and shared data contracts to `@automovie/interface`.

The compiler, in the rules of every package, is this package together with the implementation packages whose queries it installs. It owns every domain algorithm, physical calculation, selection, solve and check. Judge an expression by what it decides: even a single multiplication belongs here when it derives a physical result, such as mass from density and volume.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define a query's result or reader, track its reads or keep its result across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Write or change a pass that compiles a staging, or add a kind of state | [Passes of a staging](.agents/skills/incremental/staging.md) |
| Check loading, results across edits or cost | [Verification](.agents/skills/verification/SKILL.md) |

## General services only

Install only services that work for [any declaration](.agents/skills/contracts/clauses.md#no-subject-knowledge) that supplies their inputs. Never add a query, table, constant, option or exception that serves one motion, model or scene, and never leak session, store or orchestration workarounds into implementation packages.

[Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). A declared path, cycle or constraint, or a base motion with a target laid on it, comes first. Solve only what the rig, its joints or an interaction then requires. A force that the picture does not show, such as the lift of a flight, is no missing law.

When a correct declaration does not play, find the general law it lacks and add it to the package that owns it: `kinematics` for motion and time, `physics` for matter and contact, `geometry` for shape, `film` for picture and sound, `human` for the figure, and `interface` for a type the declaration lacks. Answer a request made for one case with the general service that covers it.

## The SDK

Say in the result what was not calculated, never as zero or as success. Propagate upstream errors and warnings across composed queries, and report damaged or refused stored entries as storage findings instead of rebuilding in silence.

- Let each owner register its declaration kinds, durability, readers, carrier relations, queries, bodies and products under their names, and look them up. Never list them in a switch or table in code, and never default an unknown kind to one generator's reader.
- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Install a family's queries and initialize its tables on its first request, never on import.
- Import implementation packages statically and only through their public roots. They never import this package. From highest to lowest they are `film`, `kinematics`, `physics`, `geometry`, then `interface`, and each may import lower ones. None of these imports `human`. This package imports `human` only to install its queries, and holds no branch or rule naming a person, skin, wearer or dressing.
- Import no `node:` module in shipped source, so that the SDK runs in a browser, and [reach no Node built-in by another way](../../.agents/skills/development/implementation.md#determinism).
