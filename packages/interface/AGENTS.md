# Interface

`@automovie/interface` is AutoMovie's pure-type contract language. It owns the authoring AST, shared domain contracts, typed findings and the query registration and read types that compiler families share. Keep the executable SDK, database, sessions, tracking and store internals in `@automovie/compiler`. [Compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership)

| Task | Skill |
| --- | --- |
| Specify units, reference frames, clocks, missing-value meanings or stable identities | [Domains](.agents/skills/domains/SKILL.md) |
| Model operations as data, edit submissions, prepared readers or cheaper reads | [Operations](.agents/skills/operations/SKILL.md) |
| Design actionable corrections, typed failure causes or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |

## Contracts

Document [constraints with JSDoc tags](../../.agents/skills/development/convention.md#comments) directly on shared fields. Keep the Human schema types in `packages/human/src/schema` aligned with those contracts.

Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel. Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix. Keep existing `kind` discriminants when adding `type` ones. [Operations](.agents/skills/operations/SKILL.md) · [Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations)

## Verify

This package has no runtime suite. Check changed contracts with the test ttsc watch and the affected consumers' unit suites. [Testing](../../.agents/skills/development/testing/SKILL.md)

Update [validationContract.ts](src/internal/test/validationContract.ts) when you intend to change a result branch, an error domain or a discriminant it asserts. If an assertion fails without such an intent, fix the contract.

The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of the field and check the value in the suite of the package that computes it. Verify the declared outcome and refusal against independent cases, including edits that should leave it unchanged.
