# Interface

`@automovie/interface` owns the authoring AST and the shared TypeScript contracts. Implementation and frontend types belong to their consumers. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

Read the [contracts](.agents/skills/contracts/SKILL.md) skill before designing or changing a contract.

## Contracts

Document [constraints with JSDoc tags](../../.agents/skills/development/convention.md#comments) directly on shared fields. Keep the [Human schema types](../human/src/schema/README.md) aligned with those contracts. Consumers configure typia in their own projects.

Keep all source type-only, with zero runtime dependencies, every import inside `src/` and `export type *` in every barrel. Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix. Keep existing `kind` discriminants when adding `type` ones. [Stages](.agents/skills/contracts/stages.md) · [Pose by time](../motions/.agents/skills/optimization/SKILL.md#prepare-by-input) · [Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations)

## Verify

Check changed contracts with the type-check watch and the affected consumers' unit suites. [Testing](../../.agents/skills/development/testing/SKILL.md)
