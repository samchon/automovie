# Interface

`@automovie/interface` is AutoMovie's pure-type contract language. It owns the authoring AST, shared domain contracts, typed findings and the query registration and read types that compiler families share. Keep the executable SDK, database, sessions, tracking and store internals in `@automovie/compiler`.

This package has no test code and runs no tests. Check changed contracts with the test ttsc watch and the affected consumers' unit suites under [testing](../../.agents/skills/development/testing/SKILL.md).

| Task | Skill |
| --- | --- |
| Decide whether a motion or rig type, union variant or field may exist | [Types](.agents/skills/types/SKILL.md) |
| Specify units, reference frames, clocks, missing-value meanings or stable identities | [Domains](.agents/skills/domains/SKILL.md) |
| Model operations as data, edit submissions, prepared readers or cheaper reads | [Operations](.agents/skills/operations/SKILL.md) |
| Design actionable corrections, typed failure causes or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |

## Contracts

Put authorable types here, following the [declaration rules](../../.agents/skills/development/convention.md#declarations). A declaration states the intended result and its inputs. What follows from them is a result type that the compiler fills. Expose a missing design choice as an authored parameter.

- Keep a type with the package that uses it. When a contract crosses package boundaries, put the shared part here, and let others import it by type.

- Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel.
- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix.
- Keep each existing `kind` discriminant. Tag a new union with `type`.
- When a Human contract with a matching `*Schema` type changes, change that type in `packages/human/src/schema` in the same change.

## Verify

The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of the field and check the value in the suite of the package that computes it, including edits that should leave it unchanged.
