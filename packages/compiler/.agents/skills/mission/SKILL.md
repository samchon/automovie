---
name: mission
description: Defines compiler SDK ownership, layering, registration, context-driven planning and boundary targets.
---

# Compiler mission

`@automovie/compiler` turns declarations into results and findings on demand and reuses work across edits. It owns sessions, the incremental dependency-tracked database, lazy family registration, cross-request stores, archive integrity, query wiring, demand gating and the binding of prepared readers to revisions.

## Ownership and exclusions

In package instructions, the compiler includes the implementation packages whose queries this SDK installs, while this package owns orchestration and reuse alone. Judge an expression by what it decides: even one multiplication deriving mass from density and volume belongs in `@automovie/geometry`.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/interface` | Authoring AST, shared data contracts, findings and shared query registration and read types |
| `@automovie/geometry` | Math, shapes, model and space assembly, mass properties and static queries |
| `@automovie/physics` | Continuous clearance, contact mechanics, cord, sheet, particle, fluid and rigid-body laws |
| `@automovie/kinematics` | Rig construction, forward kinematics, motion compilation, staging playback, edit reuse and motion audits |
| `@automovie/film` | Edit clocks, framing, visibility, lighting, sound mix, loudness and take admission |
| `@automovie/human` | Human figure modeling and anatomical laws |

When a valid declaration cannot play, add the missing general law to the owning package above rather than adding a query, table, constant, option or workaround here. Never leak session, store or orchestration workarounds into implementation packages.

## Boundaries and registration

- Let each owner register its declaration kinds, durability, readers, carrier relations, queries, bodies and products under their names, and resolve them by lookup. Never list them in a switch or closed table, and never default an unknown kind to one generator's reader.
- Treat any remaining built-in kind or reader table as a migration target to replace with owner registration, never as a capability to extend with new subjects or generators.
- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Install a family's queries and initialize its tables on its first request, never on import.
- Import implementation packages statically and only through their public roots. Implementation packages never import `@automovie/compiler`. From highest to lowest they are `film`, `kinematics`, `physics`, `geometry` and `interface`, and each may import lower ones. None imports `human`. This package imports `human` only to install its queries and holds no branch or rule naming a person, skin, wearer or dressing.
- Import no `node:` module in shipped source and [reach no Node built-in by another way](../../../../../.agents/skills/development/implementation.md#determinism), so the SDK runs in a browser.

## Context-driven planning

[Calculate as little as the picture needs](../../../../../.agents/skills/optimization/work.md#method). Trace the whole declaration, request, model and context across query boundaries before registering families, preparing inputs, digesting or invoking downstream solvers.

- Prefer a declared path, cycle, constraint or base motion with a target over a solve, and a solve over simulation. A force that the picture does not show, such as flight lift, is no missing law.
- Gate optional work by demand, including unrequested families, reports, drawing measurements and mass aggregation, while preserving required validation and diagnostics.
- Say in the result what was not calculated, never as zero or full success. Distinguish a target capability that an owner must still supply from a completed query, and propagate upstream errors, warnings and storage findings across composed queries.
- Report damaged or refused stored entries as storage findings instead of rebuilding in silence.

Verify planning, lazy loading, incremental reuse and operation bounds under [Verification](../verification/SKILL.md) and [Incremental queries](../incremental/SKILL.md).
