# Interface

`@automovie/interface` is AutoMovie's pure-type contract language. It owns the authoring AST, shared domain contracts, typed findings and the query registration and read types that compiler families share. The executable SDK, database, sessions and stores belong to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Decide whether a motion or rig type, union variant or field may exist | [Types](.agents/skills/types/SKILL.md) |
| Specify units, frames, clocks, missing-value meanings, identities, operations, edits or prepared readers | [Domains](.agents/skills/domains/SKILL.md) |
| Design corrections, causes of failure or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |

## Contracts

A declaration states the intended result and its inputs. What follows from them is a result type that the compiler fills.

- Keep a type with the package that uses it, and put here only what crosses package boundaries.
- Keep all source type-only, with no runtime dependency.
- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix.
- Keep each existing `kind` discriminant. Tag a new union with `type`.
- When a Human contract with a matching `*Schema` type changes, change that type in `packages/human/src/schema` in the same change.

This package has no tests. The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy, so trace every producer and reader of the field and check it in the suite of the package that computes it.
