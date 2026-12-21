# Interface

`@automovie/interface` is AutoMovie's pure-type contract language. It owns the authoring AST, shared domain contracts, typed findings and the query registration and read signatures that compiler families share. Keep the executable SDK, database, sessions, tracking and cache internals in `@automovie/compiler`. Keep types private to a single package with that package. [Compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership)

| Task | Skill |
| --- | --- |
| Specify units, reference frames, clocks, missing-value meanings or stable identities | [Domains](.agents/skills/domains/SKILL.md) |
| Model operations as data, edit submissions, prepared readers or cheaper reads | [Stages](.agents/skills/stages/SKILL.md) |
| Design actionable corrections, typed failure causes or verdict strengths | [Findings](.agents/skills/findings/SKILL.md) |

## Contracts

Start each primitive, template, environment and model contract from the behavior an author needs. Trace a representative use, the physical meaning of each input, the result a real reader requests and the failures an author can correct. Reconsider redundant variants, missing choices and unsourced defaults before mapping any existing call to the SDK.

Allow simple arithmetic that expresses authored parameters directly, such as doubling an authored repeat count. The same multiplication used to infer physical travel from speed and elapsed time belongs to the compiler. A helper or an arithmetic expression tree cannot turn a domain algorithm into a declaration.

Document [constraints with JSDoc tags](../../.agents/skills/development/convention.md#comments) directly on shared fields. Keep the [Human schema types](../human/src/schema/README.md) aligned with those contracts. Consumers configure typia in their own projects.

Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel. Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix. Keep existing `kind` discriminants when adding `type` ones. [Stages](.agents/skills/stages/SKILL.md) · [Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations)

## Verify

This package has no runtime suite. Check changed contracts with the type-check watch and the affected consumers' unit suites. [Testing](../../.agents/skills/development/testing/SKILL.md)

Update [validationContract.ts](src/internal/test/validationContract.ts) when you intend to change a result branch, an error domain or a discriminant it asserts. If an assertion fails without such an intent, fix the contract.

The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of the field and check the value in the suite of the package that computes it. Verify the declared outcome and refusal against independent cases, including edits that should leave it unchanged.
