# Interface

`@automovie/interface` owns the authoring AST and the shared TypeScript contracts. Implementation and frontend types belong to their consumers. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

Read the [domains](.agents/skills/domains/SKILL.md), [stages](.agents/skills/stages/SKILL.md) and [findings](.agents/skills/findings/SKILL.md) skills before designing or changing a contract.

## Contracts

Document [constraints with JSDoc tags](../../.agents/skills/development/convention.md#comments) directly on shared fields. Keep the [Human schema types](../human/src/schema/README.md) aligned with those contracts. Consumers configure typia in their own projects.

Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel. Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix. Keep existing `kind` discriminants when adding `type` ones. [Stages](.agents/skills/stages/SKILL.md) · [Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations)

## Verify

This package has no runtime suite. Check changed contracts with the type-check watch and the affected consumers' unit suites. [Testing](../../.agents/skills/development/testing/SKILL.md)

Update [validationContract.ts](src/internal/test/validationContract.ts) when you intend to change a result branch, an error domain or a discriminant it asserts. If an assertion fails without such an intent, fix the contract.

The type check cannot see a changed unit, frame, clock, missing-value meaning or failure policy. Trace every producer and reader of the field and check the value in the suite of the package that computes it.
