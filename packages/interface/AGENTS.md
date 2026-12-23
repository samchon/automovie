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

Put authorable types here under [authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability), following [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [declaration rules](../../.agents/skills/development/convention.md#declarations).

- In motion and rig types, express an action, body part or body [as a value](.agents/skills/types/SKILL.md#what-a-type-may-name), never as its own type, union variant or field.
- Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel.
- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix.
- Keep each existing `kind` discriminant. Tag a new union with `type`.
- When a Human contract with a matching `*Schema` type changes, change that type in `packages/human/src/schema` in the same change.

## Verify

The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of the field and check the value in the suite of the package that computes it, including edits that should leave it unchanged.
