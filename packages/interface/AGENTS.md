# Interface

`@automovie/interface` holds the types that cross package boundaries: the authoring AST, shared contracts, findings, and the query registration and read types that compiler families share. The executable SDK, database, sessions and stores belong to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Decide whether a motion or rig type, union variant or field may exist | [Types](.agents/skills/types/SKILL.md) |
| Specify units, frames, clocks, missing-value meanings, identities, operations, edits or prepared readers | [Domains](.agents/skills/domains/SKILL.md) |
| Design corrections, causes of failure or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |

Never add a type, variant or field because one motion, model or scene asks for it. Find what it [shares with others](.agents/skills/types/SKILL.md#test-a-type), such as an attachment, a path or a limit, and declare that.

- Let a declaration say a motion by a path, a cycle, a constraint or a base motion with a target laid on it, and add a force or a material value only where [the picture needs it](../../.agents/skills/optimization/work.md#method).
- Keep a type that only one package uses with that package, and never leak a downstream package's error type into a lower-layer contract. Keep all source here type-only, with no runtime dependency.
- A declaration states the intended result and its inputs. What follows from them is a result type that the compiler fills.
- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix, and never have a public interface extend or expose an unexported type under `src/internal/`.
- Declare generator inputs and model products through open augmentable registries so adding a generator never edits this package to list its product names or tags.
- Keep each existing `kind` discriminant. Tag a new union with `type`.

This package has no tests, and the type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of such a field, and check it in the suite of the package that computes it.
